import { db } from "@/lib/db";

export async function getAdminStats() {
  const [
    totalStudents,
    activeStudents,
    completedStudents,
    activeCourses,
    activeBatches,
    outstandingAgg,
  ] = await Promise.all([
    db.student.count(),
    db.student.count({ where: { status: "ACTIVE" } }),
    db.student.count({ where: { status: "COMPLETED" } }),
    db.course.count({ where: { status: "PUBLISHED" } }),
    db.batch.count({ where: { status: "ONGOING" } }),
    db.fee.aggregate({
      _sum: {
        remainingBalance: true,
      },
    }),
  ]);

  return {
    totalStudents,
    activeStudents,
    completedStudents,
    activeCourses,
    activeBatches,
    outstandingFees: outstandingAgg._sum.remainingBalance ?? 0,
  };
}

export async function getStudentStatusBreakdown() {
  const rows = await db.student.groupBy({
    by: ["status"],
    _count: { _all: true },
  });

  const map: Record<string, number> = {
    ACTIVE: 0,
    COMPLETED: 0,
    ON_HOLD: 0,
    DROPPED: 0,
    SUSPENDED: 0,
  };

  for (const row of rows) {
    map[row.status] = row._count._all;
  }

  return map;
}

/**
 * At-risk = average course progress below threshold.
 * Computed from real data. (Attendance-based risk was removed with the
 * attendance module in the agency-model change.)
 */
export async function getAtRiskStudents() {
  const progressThreshold = 40;

  const rows = await db.$queryRaw<
    {
      id: string;
      studentId: string;
      fullName: string;
      course: string | null;
      progress: number;
    }[]
  >`
    SELECT
      s.id,
      s."studentId",
      s."fullName",
      MIN(c.title) AS course,
      ROUND(AVG(e.progress))::int AS progress
    FROM "Student" s
    INNER JOIN "Enrollment" e ON e."studentId" = s.id
    INNER JOIN "Course" c ON c.id = e."courseId"
    WHERE s.status = 'ACTIVE'
    GROUP BY s.id, s."studentId", s."fullName"
    HAVING ROUND(AVG(e.progress)) < ${progressThreshold}
    ORDER BY progress ASC, s."fullName" ASC
  `;

  return rows.map((row) => ({
    id: row.id,
    studentId: row.studentId,
    fullName: row.fullName,
    course: row.course ?? "—",
    progress: Number(row.progress),
    reasons: [`Progress ${Number(row.progress)}%`],
  }));
}

export async function getRecentActivity(limit = 8) {
  const logs = await db.auditLog.findMany({
    orderBy: {
      timestamp: "desc",
    },
    take: limit,
    include: {
      user: {
        select: {
          username: true,
        },
      },
    },
  });

  return logs;
}

export async function getEnrollmentByCourse() {
  const courses = await db.course.findMany({
    where: {
      status: "PUBLISHED",
    },
    select: {
      title: true,
      _count: {
        select: {
          enrollments: true,
        },
      },
    },
  });

  return courses.map((course) => ({
    name: course.title,
    value: course._count.enrollments,
  }));
}
