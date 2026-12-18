var cart = {},
  sizes = {},
  filter = "all",
  view = "cart",
  payMethod = "KHQR";
PRODUCTS.forEach(function (p) {
  sizes[p.id] = "40mm";
});
function $(id) {
  return document.getElementById(id);
}
function money(n) {
  return "$" + n.toFixed(2);
}
function prod(id) {
  return PRODUCTS.filter(function (p) {
    return p.id === id;
  })[0];
}
function toast(msg) {
  var t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(function () {
    t.classList.remove("show");
  }, 2400);
}

function renderGrid() {
  var q = $("search").value.trim().toLowerCase();
  var list = PRODUCTS.filter(function (p) {
    return (
      (filter === "all" || p.cat === filter) &&
      p.name.toLowerCase().indexOf(q) > -1
    );
  });
  if (!list.length) {
    $("grid").innerHTML =
      '<div class="empty">No watch found. Try another name.</div>';
    return;
  }
  $("grid").innerHTML = list
    .map(function (p) {
      var off = Math.round((1 - p.price / p.old) * 100);
      return (
        '<article class="card"><div class="ph"><img src="' +
        p.img +
        '" alt="' +
        p.name +
        ' watch">' +
        '<span class="badge">-' +
        off +
        '%</span><span class="stock">' +
        (p.stock > 0 ? p.stock + " in stock" : "Sold out") +
        "</span></div>" +
        '<div class="card-b"><h3>' +
        p.name +
        '</h3><div class="meta">★ ' +
        p.rating +
        " · " +
        p.desc +
        "</div>" +
        '<div class="price"><b>' +
        money(p.price) +
        "</b><s>" +
        money(p.old) +
        "</s></div>" +
        '<div class="sizes">' +
        ["40mm", "42mm"]
          .map(function (s) {
            return (
              '<button class="size' +
              (sizes[p.id] === s ? " on" : "") +
              '" data-size="' +
              p.id +
              ":" +
              s +
              '">' +
              s +
              "</button>"
            );
          })
          .join("") +
        '</div><button class="add" data-add="' +
        p.id +
        '" ' +
        (p.stock < 1 ? "disabled" : "") +
        ">" +
        (p.stock < 1 ? "Sold out" : "＋ Add to cart") +
        "</button>" +
        "</div></article>"
      );
    })
    .join("");
}
function cartItems() {
  return Object.keys(cart).map(function (k) {
    return cart[k];
  });
}
function totals(city) {
  var sub = cartItems().reduce(function (s, i) {
    return s + prod(i.id).price * i.qty;
  }, 0);
  var fee = sub === 0 ? 0 : city === "province" ? 2.5 : 1.5;
  return {
    sub: sub,
    fee: fee,
    total: sub + fee,
    count: cartItems().reduce(function (s, i) {
      return s + i.qty;
    }, 0),
  };
}
function syncBadges() {
  var t = totals("pp");
  $("cartCount").textContent = t.count;
  $("bottomTotal").textContent = money(t.sub);
}
function addToCart(id) {
  var key = id + "-" + sizes[id];
  var inCart = cartItems()
    .filter(function (i) {
      return i.id === id;
    })
    .reduce(function (s, i) {
      return s + i.qty;
    }, 0);
  if (inCart >= prod(id).stock) {
    toast("Only " + prod(id).stock + " in stock");
    return;
  }
  if (cart[key]) cart[key].qty++;
  else cart[key] = { id: id, size: sizes[id], qty: 1 };
  syncBadges();
  toast("Added: " + prod(id).name + " (" + sizes[id] + ")");
}
function openDrawer(v) {
  view = v || "cart";
  renderDrawer();
  $("drawer").classList.add("open");
  $("overlay").classList.add("open");
}
function closeDrawer() {
  $("drawer").classList.remove("open");
  $("overlay").classList.remove("open");
}

function renderDrawer() {
  if (view === "checkout") return renderCheckout();
  $("drawerTitle").textContent = "Your cart";
  var items = cartItems(),
    t = totals("pp");
  if (!items.length) {
    $("drawerBody").innerHTML =
      '<p style="text-align:center;color:var(--muted);padding:34px 0">Your cart is empty.<br>Add a watch to get started.</p>';
    $("drawerFoot").innerHTML =
      '<button class="btn btn-tg" style="width:100%" onclick="closeDrawer()">Browse watches</button>';
    return;
  }
  $("drawerBody").innerHTML =
    items
      .map(function (i) {
        var p = prod(i.id),
          key = i.id + "-" + i.size;
        return (
          '<div class="line-item"><img src="' +
          p.img +
          '" alt="' +
          p.name +
          '"><div style="flex:1"><h4>' +
          p.name +
          "</h4>" +
          '<div class="meta">' +
          i.size +
          " · " +
          money(p.price) +
          "</div>" +
          '<div class="qty"><button data-dec="' +
          key +
          '" aria-label="Minus">−</button><b>' +
          i.qty +
          "</b>" +
          '<button data-inc="' +
          key +
          '" aria-label="Plus">＋</button>' +
          '<button class="rm" data-rm="' +
          key +
          '">Remove</button></div></div>' +
          "<b>" +
          money(p.price * i.qty) +
          "</b></div>"
        );
      })
      .join("") +
    '<div class="tot"><span>Subtotal</span><span>' +
    money(t.sub) +
    "</span></div>" +
    '<div class="tot"><span>Delivery (Phnom Penh)</span><span>' +
    money(t.fee) +
    "</span></div>" +
    '<div class="tot grand"><span>Total</span><span>' +
    money(t.total) +
    "</span></div>";
  $("drawerFoot").innerHTML =
    '<button class="btn btn-tg" style="width:100%" id="toCheckout">Checkout →</button>';
  $("toCheckout").onclick = function () {
    view = "checkout";
    renderDrawer();
  };
}
function renderCheckout() {
  $("drawerTitle").textContent = "Checkout";
  $("drawerBody").innerHTML =
    '<div class="field"><label>Your name</label><input id="fName" placeholder="e.g. Dara" autocomplete="name"></div>' +
    '<div class="field"><label>Phone number</label><input id="fPhone" placeholder="e.g. 012 345 678" inputmode="tel" autocomplete="tel"></div>' +
    '<div class="field"><label>Delivery area</label><select id="fCity">' +
    '<option value="pp">Phnom Penh — delivery $1.50</option>' +
    '<option value="province">Province — delivery $2.50</option></select></div>' +
    '<div class="field"><label>Address</label><textarea id="fAddr" rows="2" placeholder="Street, sangkat, khan / province"></textarea></div>' +
    '<div class="field"><label>Payment</label><div class="payrow">' +
    '<button type="button" class="pay' +
    (payMethod === "KHQR" ? " on" : "") +
    '" data-pay="KHQR">ABA KHQR<small>Pay now by QR</small></button>' +
    '<button type="button" class="pay' +
    (payMethod === "COD" ? " on" : "") +
    '" data-pay="COD">Cash on Delivery<small>Pay when your watch arrives</small></button>' +
    "</div></div>" +
    (payMethod === "KHQR"
      ? '<div class="field"><label>Scan KHQR — pay shop owner</label>' +
        (typeof KHQR_IMAGE !== "undefined" && KHQR_IMAGE
          ? '<img src="' + KHQR_IMAGE + '" alt="Shop KHQR" style="width:220px;max-width:100%;display:block;margin:8px auto;background:#fff;padding:10px;border-radius:14px">' +
            '<p style="text-align:center;opacity:.8">Pay to: ' + KHQR_NAME + '<br>Then place order + send receipt in bot chat.</p>'
          : '<p style="text-align:center;opacity:.8;padding:18px;border:1px dashed #777;border-radius:14px">Demo: shop KHQR image appears here.<br>Client gives KHQR, you add it in setup.</p>') +
        "</div>"
      : "") +
    '<div id="coTotals"></div><div class="err" id="coErr"></div>';
  function paintTotals() {
    var tt = totals($("fCity").value);
    $("coTotals").innerHTML =
      '<div class="tot"><span>Subtotal</span><span>' +
      money(tt.sub) +
      "</span></div>" +
      '<div class="tot"><span>Delivery</span><span>' +
      money(tt.fee) +
      "</span></div>" +
      '<div class="tot grand"><span>Total to pay</span><span>' +
      money(tt.total) +
      "</span></div>";
  }
  paintTotals();
  $("fCity").onchange = paintTotals;
  Array.prototype.forEach.call(
    document.querySelectorAll("[data-pay]"),
    function (b) {
      b.onclick = function () {
        payMethod = b.getAttribute("data-pay");
        var v = {
          n: $("fName").value,
          p: $("fPhone").value,
          c: $("fCity").value,
          a: $("fAddr").value,
        };
        renderCheckout();
        $("fName").value = v.n;
        $("fPhone").value = v.p;
        $("fCity").value = v.c;
        $("fAddr").value = v.a;
        $("fCity").dispatchEvent(new Event("change"));
      };
    },
  );
  $("drawerFoot").innerHTML =
    '<div style="display:flex;gap:10px"><button class="btn btn-ghost" id="backCart">← Cart</button>' +
    '<button class="btn btn-tg" style="flex:1" id="placeOrder">Place order</button></div>';
  $("backCart").onclick = function () {
    view = "cart";
    renderDrawer();
  };
  $("placeOrder").onclick = function () {
    var name = $("fName").value.trim(),
      phone = $("fPhone").value.trim(),
      addr = $("fAddr").value.trim(),
      city = $("fCity").value;
    if (!name || phone.replace(/\D/g, "").length < 8 || !addr) {
      $("coErr").textContent =
        "Please add your name, phone number and address.";
      return;
    }
    placeOrder(name, phone, addr, city);
  };
}
async function placeOrder(name, phone, addr, city) {
  if (window.API_BASE && window.Telegram?.WebApp?.initData) {
    try {
      var res = await fetch(API_BASE + "/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initData: Telegram.WebApp.initData,
          items: cartItems(),
          customer: { name, phone, address: addr, city: city === "pp" ? "Phnom Penh" : "Province" },
          paymentMethod: payMethod,
        }),
      });
      var data = await res.json();
      if (!res.ok) throw new Error(data.error || "Order failed");
      cart = {}; syncBadges(); renderGrid(); closeDrawer();
      toast("Order " + data.orderId + " received");
      return;
    } catch (e) { toast(e.message); return; }
  }
  var t = totals(city);
  var orderId = "ORD-" + String(Date.now()).slice(-6);
  var lines = cartItems().map(function (i) {
    var p = prod(i.id);
    return (
      "• " +
      p.name +
      " (" +
      i.size +
      ") x" +
      i.qty +
      " — " +
      money(p.price * i.qty)
    );
  });
  var msg =
    "⌚ ORDER " +
    orderId +
    "\n" +
    name +
    "\n" +
    phone +
    "\n" +
    addr +
    " (" +
    (city === "pp" ? "Phnom Penh" : "Province") +
    ")\nPayment: " +
    payMethod +
    "\n\n" +
    lines.join("\n") +
    "\nDelivery: " +
    money(t.fee) +
    "\nTotal: " +
    money(t.total);
  cartItems().forEach(function (i) {
    prod(i.id).stock = Math.max(0, prod(i.id).stock - i.qty);
  });
  cart = {};
  syncBadges();
  renderGrid();
  closeDrawer();
  $("modalCard").innerHTML =
    "<h3>Thank you — order received</h3>" +
    '<p style="color:var(--muted);line-height:1.55;margin:0">We will contact you to confirm your order. ' +
    (payMethod === "KHQR"
      ? "Please send your KHQR payment receipt in this chat."
      : "Please have cash ready when your watch arrives.") +
    "</p>" +
    '<div class="tgmsg">' +
    msg.replace(/</g, "&lt;") +
    "</div>" +
    '<div class="btnrow"><button class="btn btn-tg" id="copyOrder">Copy order</button>' +
    '<button class="btn btn-ghost" id="closeModal">Continue shopping</button></div>';
  $("modal").classList.add("open");
  $("copyOrder").onclick = function () {
    copyText(msg, "Order copied");
  };
  $("closeModal").onclick = function () {
    $("modal").classList.remove("open");
  };
}
function copyText(text, ok) {
  function fallback() {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      toast(ok);
    } catch (e) {
      toast("Copy failed — long-press to copy");
    }
    ta.remove();
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      toast(ok);
    }, fallback);
  } else fallback();
}

document.addEventListener("click", function (e) {
  var add = e.target.closest("[data-add]"),
    sz = e.target.closest("[data-size]"),
    inc = e.target.closest("[data-inc]"),
    dec = e.target.closest("[data-dec]"),
    rm = e.target.closest("[data-rm]");
  if (add) addToCart(+add.getAttribute("data-add"));
  if (sz) {
    var parts = sz.getAttribute("data-size").split(":");
    sizes[parts[0]] = parts[1];
    renderGrid();
  }
  if (inc) {
    var k = inc.getAttribute("data-inc"),
      it = cart[k];
    if (
      cartItems()
        .filter(function (i) {
          return i.id === it.id;
        })
        .reduce(function (s, i) {
          return s + i.qty;
        }, 0) >= prod(it.id).stock
    ) {
      toast("No more in stock");
    } else it.qty++;
    syncBadges();
    renderDrawer();
  }
  if (dec) {
    var k2 = dec.getAttribute("data-dec");
    cart[k2].qty--;
    if (cart[k2].qty < 1) delete cart[k2];
    syncBadges();
    renderDrawer();
  }
  if (rm) {
    delete cart[rm.getAttribute("data-rm")];
    syncBadges();
    renderDrawer();
  }
});
Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (c) {
  c.onclick = function () {
    Array.prototype.forEach.call(
      document.querySelectorAll(".chip"),
      function (x) {
        x.classList.remove("on");
      },
    );
    c.classList.add("on");
    filter = c.getAttribute("data-filter");
    renderGrid();
  };
});
$("search").addEventListener("input", renderGrid);
$("openCart").onclick = function () {
  openDrawer("cart");
};
$("bottomCart").onclick = function () {
  openDrawer("cart");
};
$("closeDrawer").onclick = closeDrawer;
$("overlay").onclick = closeDrawer;
$("modal").addEventListener("click", function (e) {
  if (e.target === $("modal")) $("modal").classList.remove("open");
});
renderGrid();
syncBadges();
