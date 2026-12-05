(function () {
  var form = document.getElementById("login"), msg = document.getElementById("loginMsg");
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = form.querySelector("button"), pw = document.getElementById("pw").value;
    btn.disabled = true; btn.textContent = "Signing in…"; msg.textContent = "";
    try {
      var r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      var j = await r.json();
      if (!j.ok) throw new Error(j.error);
      location.reload();
    } catch (err) {
      msg.textContent = err.message || "Could not sign in. Try again.";
      btn.disabled = false; btn.textContent = "Sign in";
    }
  });
})();
