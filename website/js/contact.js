document.getElementById('ctForm').addEventListener('submit', function (e) {
  e.preventDefault();
  var name = document.getElementById('ctName').value.trim();
  var phone = document.getElementById('ctPhone').value.trim();
  var course = document.getElementById('ctCourse').value;
  var msg = document.getElementById('ctMsg').value.trim();
  var text = 'Assalam-o-Alaikum, I am ' + name + '.\nInterested in: ' + course + '\n' + msg;
  if (phone) text += '\nMy number: ' + phone;
  window.open('https://wa.me/923196986032?text=' + encodeURIComponent(text), '_blank');
});
