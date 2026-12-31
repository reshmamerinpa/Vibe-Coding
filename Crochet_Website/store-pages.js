(() => {
  "use strict";

  const CART_STORAGE_KEY = "crochetByMerin.cart";
  const WISHLIST_STORAGE_KEY = "crochetByMerin.wishlist";
  const products = [
    {
      id: "daisy-hair-clip",
      name: "Daisy Hair Clip",
      price: 250,
      image: "images/Flower2.jpeg",
      description: "A sweet, soft crochet daisy to brighten your favorite hairstyle. Handmade with care."
    },
    {
      id: "cozy-beanie",
      name: "Cozy Beanie",
      price: 650,
      image: "images/cap.jpeg",
      description: "A cozy, soft crochet beanie for chilly mornings and relaxed everyday wear."
    },
    {
      id: "tulip-bouquet",
      name: "Tulip Bouquet",
      price: 799,
      image: "images/flower3.jpeg",
      description: "A colorful crochet tulip bouquet that keeps its cheerful, just-picked look all year."
    },
    {
      id: "sunflower-gift-tag",
      name: "Sunflower Gift Tag",
      price: 150,
      image: "images/bagcharm.jpeg",
      description: "A small handmade crochet sunflower gift tag, perfect for adding a personal touch to a present."
    },
    {
      id: "crochet-stool-cover",
      name: "Crochet Stool Cover",
      price: 1200,
      image: "images/runner.jpeg",
      description: "A one-of-a-kind crochet cover that adds a soft, handmade touch to your home."
    }
  ];
  const productsById = new Map(products.map((product) => [product.id, product]));
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
  const state = {
    cart: readCart(),
    wishlist: readWishlist()
  };

  function readCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
      if (!Array.isArray(saved)) {
        throw new TypeError("Saved cart data must be an array.");
      }

      return saved.reduce((cart, item) => {
        if (!item || typeof item !== "object") {
          return cart;
        }
        const product = productsById.get(item.id);
        const quantity = Number(item.quantity);
        if (!product || !Number.isInteger(quantity) || quantity < 1) {
          return cart;
        }

        const existing = cart.find((entry) => entry.id === product.id);
        if (existing) {
          existing.quantity += quantity;
        } else {
          cart.push({ ...product, quantity });
        }
        return cart;
      }, []);
    } catch (error) {
      console.error("Could not read the saved shopping cart.", error);
      return [];
    }
  }

  function readWishlist() {
    try {
      const saved = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || "[]");
      if (!Array.isArray(saved)) {
        throw new TypeError("Saved wishlist data must be an array.");
      }
      return Array.from(new Set(saved.filter((id) => productsById.has(id))));
    } catch (error) {
      console.error("Could not read the saved wishlist.", error);
      return [];
    }
  }

  function writeCart() {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(state.cart.map(({ id, quantity }) => ({ id, quantity })))
      );
      return true;
    } catch (error) {
      console.error("Could not save the shopping cart.", error);
      return false;
    }
  }

  function writeWishlist() {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(state.wishlist));
      return true;
    } catch (error) {
      console.error("Could not save the wishlist.", error);
      return false;
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };
      return entities[character];
    });
  }

  function updateHeaderCounts() {
    const cartCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartBadge = document.querySelector(".bag-count");
    const wishlistBadge = document.querySelector(".wishlist-count");
    const cartLink = document.querySelector(".bag-link");
    const wishlistLink = document.querySelector(".wishlist-link");

    if (cartBadge) {
      cartBadge.textContent = String(cartCount);
      cartLink.setAttribute("aria-label", `Shopping cart, ${cartCount} items`);
    }
    if (wishlistBadge) {
      wishlistBadge.textContent = String(state.wishlist.length);
      wishlistLink.setAttribute("aria-label", `Wishlist, ${state.wishlist.length} items`);
    }
  }

  function showActionMessage(message, isError) {
    const notice = document.querySelector("#storeActionNotice");
    if (!notice) {
      return;
    }
    notice.textContent = message;
    notice.classList.toggle("error", Boolean(isError));
  }

  function addToCart(productId) {
    const product = productsById.get(productId);
    if (!product) {
      console.error(`Cannot find product "${productId}" to add to the cart.`);
      showActionMessage("This product could not be added.", true);
      return;
    }

    const existing = state.cart.find((item) => item.id === productId);
    if (existing) {
      existing.quantity += 1;
    } else {
      state.cart.push({ ...product, quantity: 1 });
    }

    const saved = writeCart();
    updateHeaderCounts();
    renderCartPage();
    renderPaymentPage();
    showActionMessage(
      saved
        ? `${product.name} added to your cart.`
        : `${product.name} added, but could not be saved on this device.`,
      !saved
    );
  }

  function productCardMarkup(product, isWishlistPage) {
    const isSaved = state.wishlist.includes(product.id);
    const wishlistAction = isWishlistPage ? "remove-wishlist" : "toggle-wishlist";
    const wishlistLabel = isWishlistPage ? "Remove from wishlist" : (isSaved ? "Remove from wishlist" : "Add to wishlist");

    return `
      <article class="product-card" data-product-id="${escapeHTML(product.id)}">
        <div class="product-photo">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" loading="lazy">
          <button class="wish-button ${isSaved ? "active" : ""}" type="button" data-store-action="${wishlistAction}" data-product-id="${escapeHTML(product.id)}" aria-label="${wishlistLabel}" aria-pressed="${isSaved}">
            <i class="bi ${isSaved ? "bi-heart-fill" : "bi-heart"}" aria-hidden="true"></i>
          </button>
          <button class="add-button" type="button" data-store-action="add-cart" data-product-id="${escapeHTML(product.id)}" aria-label="Add ${escapeHTML(product.name)} to cart">
            <i class="bi bi-bag-plus" aria-hidden="true"></i><span>Add to cart</span>
          </button>
        </div>
        <div class="product-info">
          <h3>${escapeHTML(product.name)}</h3>
          <span class="product-price">${money.format(product.price)}</span>
        </div>
      </article>
    `;
  }

  function renderShopPage() {
    const grid = document.querySelector("#storeProductGrid");
    if (!grid) {
      return;
    }

    const search = document.querySelector("#storeSearch");
    const emptyMessage = document.querySelector("#storeSearchEmpty");
    const query = search.value.trim().toLocaleLowerCase();
    const matches = products.filter((product) => product.name.toLocaleLowerCase().includes(query));

    grid.innerHTML = matches.map((product) => productCardMarkup(product, false)).join("");
    emptyMessage.hidden = matches.length > 0;
  }

  function renderWishlistPage() {
    const grid = document.querySelector("#wishlistProductGrid");
    if (!grid) {
      return;
    }

    const savedProducts = state.wishlist
      .map((id) => productsById.get(id))
      .filter(Boolean);
    const emptyMessage = document.querySelector("#wishlistPageEmpty");

    grid.innerHTML = savedProducts.map((product) => productCardMarkup(product, true)).join("");
    emptyMessage.hidden = savedProducts.length > 0;
  }

  function renderCartPage() {
    const itemsElement = document.querySelector("#cartPageItems");
    if (!itemsElement) {
      return;
    }

    const emptyMessage = document.querySelector("#cartPageEmpty");
    const content = document.querySelector("#cartPageContent");
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    emptyMessage.hidden = state.cart.length > 0;
    content.hidden = state.cart.length === 0;
    itemsElement.innerHTML = state.cart.map((item) => `
      <article class="store-line-item">
        <img class="store-line-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">
        <div>
          <h2>${escapeHTML(item.name)}</h2>
          <p>${money.format(item.price)} each</p>
          <div class="cart-item-controls" aria-label="Quantity controls for ${escapeHTML(item.name)}">
            <button class="cart-quantity-button" type="button" data-store-action="decrease-cart" data-product-id="${escapeHTML(item.id)}" aria-label="Decrease ${escapeHTML(item.name)} quantity" ${item.quantity === 1 ? "disabled" : ""}>−</button>
            <span class="cart-quantity" aria-live="polite">${item.quantity}</span>
            <button class="cart-quantity-button" type="button" data-store-action="increase-cart" data-product-id="${escapeHTML(item.id)}" aria-label="Increase ${escapeHTML(item.name)} quantity">+</button>
            <button class="cart-remove-button" type="button" data-store-action="remove-cart" data-product-id="${escapeHTML(item.id)}">Remove</button>
          </div>
        </div>
        <strong class="store-line-total">${money.format(item.price * item.quantity)}</strong>
      </article>
    `).join("");

    const subtotalElement = document.querySelector("#cartPageSubtotal");
    const totalElement = document.querySelector("#cartPageTotal");
    if (subtotalElement && totalElement) {
      subtotalElement.textContent = money.format(subtotal);
      totalElement.textContent = money.format(subtotal);
    }
  }

  function renderPaymentPage() {
    const content = document.querySelector("#paymentContent");
    if (!content) {
      return;
    }

    const emptyMessage = document.querySelector("#paymentEmptyState");
    const orderItems = document.querySelector("#paymentOrderItems");
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    content.hidden = state.cart.length === 0;
    emptyMessage.hidden = state.cart.length > 0;
    orderItems.innerHTML = state.cart.map((item) => `
      <li><span>${escapeHTML(item.name)} × ${item.quantity}</span><strong>${money.format(item.price * item.quantity)}</strong></li>
    `).join("");
    document.querySelector("#paymentSubtotal").textContent = money.format(subtotal);
    document.querySelector("#paymentTotal").textContent = money.format(subtotal);
  }

  function handleStoreAction(event) {
    const button = event.target.closest("[data-store-action]");
    if (!button) {
      return;
    }

    const productId = button.dataset.productId;
    const action = button.dataset.storeAction;

    if (action === "add-cart") {
      addToCart(productId);
      return;
    }

    if (action === "toggle-wishlist" || action === "remove-wishlist") {
      const alreadySaved = state.wishlist.includes(productId);
      state.wishlist = alreadySaved
        ? state.wishlist.filter((id) => id !== productId)
        : [...state.wishlist, productId];
      const saved = writeWishlist();
      updateHeaderCounts();
      renderShopPage();
      renderWishlistPage();
      showActionMessage(
        saved
          ? (alreadySaved ? "Removed from your wishlist." : "Added to your wishlist.")
          : "Your wishlist changed, but could not be saved on this device.",
        !saved
      );
      return;
    }

    const cartItem = state.cart.find((item) => item.id === productId);
    if (!cartItem) {
      return;
    }
    if (action === "increase-cart") {
      cartItem.quantity += 1;
    } else if (action === "decrease-cart" && cartItem.quantity > 1) {
      cartItem.quantity -= 1;
    } else if (action === "remove-cart") {
      state.cart = state.cart.filter((item) => item.id !== productId);
    }

    const saved = writeCart();
    updateHeaderCounts();
    renderCartPage();
    renderPaymentPage();
    if (!saved) {
      showActionMessage("Your cart changed, but could not be saved on this device.", true);
    }
  }

  function initializeNavigation() {
    const menu = document.querySelector("#siteNavMenu");
    if (!menu || !window.bootstrap) {
      return;
    }

    menu.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 991.98px)").matches) {
          window.bootstrap.Collapse.getOrCreateInstance(menu).hide();
        }
      });
    });
  }

  function initializeShopSearch() {
    const search = document.querySelector("#storeSearch");
    const form = search && search.closest("form");
    if (!search) {
      return;
    }

    form.addEventListener("submit", (event) => event.preventDefault());
    search.addEventListener("input", renderShopPage);
  }

  function initializeAuthForms() {
    const loginForm = document.querySelector("#loginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const message = document.querySelector("#loginMessage");
        message.classList.remove("error");

        if (!loginForm.checkValidity()) {
          message.textContent = "Enter a valid email address and password to continue.";
          message.classList.add("error");
          loginForm.querySelector(":invalid").focus();
          return;
        }

        message.textContent = "This demo is not connected to an authentication service. No credentials were stored.";
      });
    }

    const signupForm = document.querySelector("#signupForm");
    if (signupForm) {
      signupForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const message = document.querySelector("#signupMessage");
        const password = document.querySelector("#signupPassword");
        const confirmation = document.querySelector("#signupConfirm");
        message.classList.remove("error");

        if (!signupForm.checkValidity()) {
          message.textContent = "Please complete each field with a valid email and an 8-character password.";
          message.classList.add("error");
          signupForm.querySelector(":invalid").focus();
          return;
        }
        if (password.value !== confirmation.value) {
          message.textContent = "Those passwords do not match. Please try again.";
          message.classList.add("error");
          confirmation.focus();
          return;
        }

        message.textContent = "This demo is not connected to an account service. Your details were not stored.";
      });
    }
  }

  function initializePaymentForm() {
    const form = document.querySelector("#paymentForm");
    if (!form) {
      return;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const message = document.querySelector("#paymentMessage");
      message.classList.remove("error");

      if (state.cart.length === 0) {
        message.textContent = "Your cart is empty. Add an item before checking out.";
        message.classList.add("error");
        return;
      }

      if (!form.checkValidity()) {
        message.textContent = "Please check the delivery details and try again.";
        message.classList.add("error");
        form.querySelector(":invalid").focus();
        return;
      }

      message.textContent = "Your details look complete. This is a demo only: no order was placed, no payment was processed, and your details were not saved.";
    });
  }

  document.addEventListener("click", handleStoreAction);
  updateHeaderCounts();
  renderShopPage();
  renderWishlistPage();
  renderCartPage();
  renderPaymentPage();
  initializeNavigation();
  initializeShopSearch();
  initializeAuthForms();
  initializePaymentForm();
})();
