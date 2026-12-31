(function () {
  // Posts the sign-up to the Netlify relay that holds the Follow Up Boss key.
  // No key ever lives in this file. If the relay is missing or fails, the visitor
  // is offered a text to Laura instead.
  var LAURA_SMS = "+19412041687";
  function digits(s) { return (s || "").replace(/\D/g, ""); }

  document.querySelectorAll("[data-lead-form]").forEach(function (form) {
    var status = form.querySelector(".kw-status");
    var fallback = form.querySelector(".kw-fallback");
    var btn = form.querySelector('button[type="submit"]');
    var opened = Date.now();
    var kind = form.getAttribute("data-lead-form") || "listings";

    function say(msg, isErr) {
      status.hidden = false;
      status.textContent = msg;
      status.className = "kw-status" + (isErr ? " err" : "");
    }
    function val(n) { var el = form.elements[n]; return el ? (el.value || "").trim() : ""; }

    form.addEventListener("input", function () {
      if (status && status.className.indexOf("err") !== -1) status.hidden = true;
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (fallback) fallback.hidden = true;
      if (status) status.hidden = true;

      var name = val("name"), phone = val("phone"), email = val("email");
      var timeline = val("timeline"), address = val("address");
      if (!name) { say("Please add your name.", true); form.elements.name.focus(); return; }
      if (kind === "valuation") {
        if (address.length < 5) { say("Please add the property address so Laura can prepare the report.", true); form.elements.address.focus(); return; }
      } else {
        if (!timeline) { say("Please choose a timeline.", true); form.elements.timeline.focus(); return; }
      }
      if (!phone && !email) { say("Please add a phone or an email so Laura can reach you.", true); form.elements.phone.focus(); return; }
      if (phone && digits(phone).length < 10) { say("That phone number looks short. Please include the area code.", true); form.elements.phone.focus(); return; }
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say("That email does not look right. Please check it.", true); form.elements.email.focus(); return; }
      if (!form.elements.consent.checked) { say("Please check the box so Laura can contact you.", true); return; }

      var endpoint = form.getAttribute("data-endpoint") || "";
      if (!endpoint || endpoint.indexOf("__RELAY_URL__") !== -1) {
        if (fallback) fallback.hidden = false;
        return;
      }

      btn.disabled = true;
      var original = btn.textContent;
      btn.textContent = "Sending...";
      var payload = {
        name: name, phone: phone, email: email,
        timeline: timeline, message: (kind === "market-report" ? "Monthly Lake Keowee market report request. " : "") + val("message"),
        company: val("company"),
        elapsedMs: Date.now() - opened,
        consent: true,
        form: kind,
        page: location.href, pagePath: location.pathname, title: document.title, referrer: document.referrer
      };
      if (kind === "valuation") { payload.form = "valuation"; payload.address = address; }
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error("bad status");
        form.classList.add("done");
        var first = name.split(" ")[0];
        var thanks = kind === "market-report"
          ? "Thank you, " + first + ". Laura will send you the monthly Lake Keowee market report. You can also call or text her at (941) 204-1687."
          : kind === "valuation"
          ? "Thank you, " + first + ". Laura will prepare a comparable-sales report for your home and be in touch shortly. You can also call or text her at (941) 204-1687."
          : "Thank you, " + first + ". Laura will send you new Lake Keowee listings and the relocation guide shortly. You can also call or text her at (941) 204-1687.";
        say(thanks, false);
      }).catch(function () {
        if (fallback) fallback.hidden = false;
      }).then(function () {
        btn.disabled = false;
        btn.textContent = original;
      });
    });
  });
})();
