(() => {
  "use strict";

  const CART_STORAGE_KEY = "crochetByMerin.cart";
  const WISHLIST_STORAGE_KEY = "crochetByMerin.wishlist";
  const productCards = Array.from(document.querySelectorAll(".product-card"));
  const products = productCards.map((card) => {
    const priceText = card.querySelector(".product-price").textContent;
    return {
      id: card.dataset.productId,
      name: card.querySelector(".product-info h3").textContent.trim(),
      image: card.querySelector(".product-photo img").getAttribute("src"),
      price: Number(priceText.replace(/[^\d]/g, "")),
      description: card.dataset.description
    };
  });
  const productsById = new Map(products.map((product) => [product.id, product]));
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
  const state = {
    cart: [],
    wishlist: []
  };
  const toastElement = document.querySelector("#siteToast");
  const toastMessage = document.querySelector("#toastMessage");
  const toast = window.bootstrap
    ? window.bootstrap.Toast.getOrCreateInstance(toastElement, { delay: 2600 })
    : null;

  function showToast(message) {
    if (!toast || !toastElement || !toastMessage) {
      console.warn("Bootstrap Toast is unavailable; notification was not shown.");
      return;
    }

    toastMessage.textContent = message;
    toast.show();
  }

  function loadCartFromStorage() {
    try {
      const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");

      if (!Array.isArray(savedCart)) {
        throw new TypeError("Saved cart data must be an array.");
      }

      return savedCart.reduce((cart, item) => {
        if (!item || typeof item !== "object") {
          return cart;
        }

        const product = productsById.get(item.id);
        const quantity = Number(item.quantity);
        if (!product || !Number.isInteger(quantity) || quantity < 1) {
          return cart;
        }

        const existingItem = cart.find((cartItem) => cartItem.id === product.id);
        if (existingItem) {
          existingItem.quantity += quantity;
        } else {
          cart.push({ ...product, quantity });
        }
        return cart;
      }, []);
    } catch (error) {
      console.error("Could not load the saved cart from localStorage.", error);
      return [];
    }
  }

  function saveCartToStorage() {
    try {
      const savedCart = state.cart.map(({ id, quantity }) => ({ id, quantity }));
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(savedCart));
      return true;
    } catch (error) {
      console.error("Could not save the cart to localStorage.", error);
      return false;
    }
  }

  function loadWishlistFromStorage() {
    try {
      const savedWishlist = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || "[]");

      if (!Array.isArray(savedWishlist)) {
        throw new TypeError("Saved wishlist data must be an array.");
      }

      return Array.from(new Set(savedWishlist.filter((id) => productsById.has(id))));
    } catch (error) {
      console.error("Could not load the saved wishlist from localStorage.", error);
      return [];
    }
  }

  function saveWishlistToStorage() {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(state.wishlist));
      return true;
    } catch (error) {
      console.error("Could not save the wishlist to localStorage.", error);
      return false;
    }
  }

  function updateCartCount() {
    const count = state.cart.reduce((total, item) => total + item.quantity, 0);
    const countElement = document.querySelector(".bag-count");
    const cartButton = document.querySelector(".bag-link");
    const titleCount = document.querySelector(".cart-title-count");

    countElement.textContent = String(count);
    cartButton.setAttribute("aria-label", `Shopping cart, ${count} items`);
    titleCount.textContent = count ? `(${count})` : "";
  }

  function updateWishlistCount() {
    const count = state.wishlist.length;
    const countElement = document.querySelector(".wishlist-count");
    const wishlistLink = document.querySelector(".wishlist-link");

    countElement.textContent = String(count);
    wishlistLink.setAttribute("aria-label", `Wishlist, ${count} items`);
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

  function renderCart() {
    const cartItems = document.querySelector("#cartItems");
    const emptyMessage = document.querySelector("#cartEmptyMessage");
    const summary = document.querySelector("#cartSummary");
    const emptyActions = document.querySelector("#cartDrawerEmptyActions");
    const subtotalElement = document.querySelector("#cartSubtotal");
    const totalElement = document.querySelector("#cartTotal");
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    emptyMessage.hidden = state.cart.length > 0;
    emptyActions.hidden = state.cart.length > 0;
    summary.hidden = state.cart.length === 0;
    cartItems.innerHTML = state.cart.map((item) => `
      <article class="cart-item">
        <img class="cart-item-image" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name)}">
        <div>
          <h3>${escapeHTML(item.name)}</h3>
          <p class="cart-item-price">${money.format(item.price)}</p>
          <div class="cart-item-controls" aria-label="Quantity controls for ${escapeHTML(item.name)}">
            <button class="cart-quantity-button" type="button" data-cart-action="decrease" data-product-id="${escapeHTML(item.id)}" aria-label="Decrease ${escapeHTML(item.name)} quantity" ${item.quantity === 1 ? "disabled" : ""}>−</button>
            <span class="cart-quantity" aria-live="polite">${item.quantity}</span>
            <button class="cart-quantity-button" type="button" data-cart-action="increase" data-product-id="${escapeHTML(item.id)}" aria-label="Increase ${escapeHTML(item.name)} quantity">+</button>
            <button class="cart-remove-button" type="button" data-cart-action="remove" data-product-id="${escapeHTML(item.id)}">Remove</button>
          </div>
        </div>
        <strong class="cart-item-subtotal">${money.format(item.price * item.quantity)}</strong>
      </article>
    `).join("");
    subtotalElement.textContent = money.format(subtotal);
    totalElement.textContent = money.format(subtotal);
  }

  function initializeCategoryCarousel() {
    const track = document.querySelector("#categoryTrack");
    const leftButton = document.querySelector('[data-category-scroll="left"]');
    const rightButton = document.querySelector('[data-category-scroll="right"]');
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (!track || !leftButton || !rightButton) {
      return;
    }

    const updateButtons = () => {
      const maxScroll = track.scrollWidth - track.clientWidth;
      leftButton.disabled = track.scrollLeft <= 1;
      rightButton.disabled = maxScroll <= 1 || track.scrollLeft >= maxScroll - 1;
    };

    const scrollTrack = (direction) => {
      track.scrollBy({
        left: direction * track.clientWidth * 0.8,
        behavior: prefersReducedMotion.matches ? "auto" : "smooth"
      });
    };

    leftButton.addEventListener("click", () => scrollTrack(-1));
    rightButton.addEventListener("click", () => scrollTrack(1));
    track.addEventListener("scroll", updateButtons, { passive: true });
    track.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        scrollTrack(event.key === "ArrowRight" ? 1 : -1);
      }
    });
    track.addEventListener("wheel", (event) => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        track.scrollBy({
          left: event.deltaY,
          behavior: prefersReducedMotion.matches ? "auto" : "smooth"
        });
      }
    }, { passive: false });
    window.addEventListener("resize", updateButtons);
    requestAnimationFrame(updateButtons);
  }

  function initializeProductSearch() {
    const searchInput = document.querySelector("#productSearch");
    const searchModal = document.querySelector("#searchModal");
    const searchStatus = document.querySelector("#searchStatus");
    const emptyMessage = document.querySelector("#searchEmptyMessage");

    if (!searchInput || !searchModal) {
      return;
    }

    const filterProducts = () => {
      const query = searchInput.value.trim().toLocaleLowerCase();
      let matches = 0;

      productCards.forEach((card) => {
        const name = card.querySelector(".product-info h3").textContent.toLocaleLowerCase();
        const isMatch = !query || name.includes(query);
        card.hidden = !isMatch;
        if (isMatch) {
          matches += 1;
        }
      });

      emptyMessage.hidden = !query || matches > 0;
      searchStatus.textContent = query
        ? `${matches} ${matches === 1 ? "product" : "products"} found.`
        : "Type to filter products in the shop.";
    };

    searchInput.addEventListener("input", filterProducts);
    searchModal.addEventListener("shown.bs.modal", () => searchInput.focus());
    searchModal.addEventListener("hidden.bs.modal", () => {
      searchInput.value = "";
      filterProducts();
    });
  }

  function initializeShoppingCart() {
    const cartItems = document.querySelector("#cartItems");

    state.cart = loadCartFromStorage();
    updateCartCount();
    renderCart();

    document.addEventListener("click", (event) => {
      const addButton = event.target.closest("[data-cart-add]");
      if (!addButton) {
        return;
      }

      const productCard = addButton.closest(".product-card");
      const productId = addButton.dataset.productId || productCard?.dataset.productId;
      const product = productsById.get(productId);

      if (!product) {
        console.error(`Cannot add unknown product "${productId}" to the cart.`);
        showToast("Sorry, this product could not be added.");
        return;
      }

      const existingItem = state.cart.find((item) => item.id === product.id);
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        state.cart.push({ ...product, quantity: 1 });
      }

      const saved = saveCartToStorage();
      updateCartCount();
      renderCart();
      showToast(saved
        ? `${product.name} added to your cart.`
        : `${product.name} added, but could not be saved on this device.`);
    });

    cartItems.addEventListener("click", (event) => {
      const actionButton = event.target.closest("[data-cart-action]");
      if (!actionButton) {
        return;
      }

      const item = state.cart.find((cartItem) => cartItem.id === actionButton.dataset.productId);
      if (!item) {
        return;
      }

      if (actionButton.dataset.cartAction === "increase") {
        item.quantity += 1;
      } else if (actionButton.dataset.cartAction === "decrease" && item.quantity > 1) {
        item.quantity -= 1;
      } else if (actionButton.dataset.cartAction === "remove") {
        state.cart = state.cart.filter((cartItem) => cartItem.id !== item.id);
      }

      const saved = saveCartToStorage();
      updateCartCount();
      renderCart();
      if (!saved) {
        showToast("Your cart changed, but could not be saved on this device.");
      }
    });
  }

  function initializeWishlist() {
    state.wishlist = loadWishlistFromStorage();

    const renderWishlistButtons = () => {
      productCards.forEach((card) => {
        const button = card.querySelector("[data-wishlist-toggle]");
        const isActive = state.wishlist.includes(card.dataset.productId);
        const icon = button.querySelector("i");

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
        button.setAttribute(
          "aria-label",
          `${isActive ? "Remove" : "Add"} ${card.querySelector(".product-info h3").textContent.trim()} ${isActive ? "from" : "to"} wishlist`
        );
        icon.classList.toggle("bi-heart-fill", isActive);
        icon.classList.toggle("bi-heart", !isActive);
      });
    };

    updateWishlistCount();
    renderWishlistButtons();

    document.addEventListener("click", (event) => {
      const button = event.target.closest("[data-wishlist-toggle]");
      if (!button) {
        return;
      }

      const productCard = button.closest(".product-card");
      const productId = productCard.dataset.productId;
      const isSaved = state.wishlist.includes(productId);

      state.wishlist = isSaved
        ? state.wishlist.filter((id) => id !== productId)
        : [...state.wishlist, productId];

      const saved = saveWishlistToStorage();
      updateWishlistCount();
      renderWishlistButtons();
      showToast(saved
        ? (isSaved ? "Removed from your wishlist." : "Added to your wishlist.")
        : "Your wishlist changed, but could not be saved on this device.");
    });
  }

  function initializeProductQuickView() {
    const modalElement = document.querySelector("#quickViewModal");
    const modal = window.bootstrap
      ? window.bootstrap.Modal.getOrCreateInstance(modalElement)
      : null;
    const title = document.querySelector("#quickViewTitle");
    const image = document.querySelector("#quickViewImage");
    const description = document.querySelector("#quickViewDescription");
    const price = document.querySelector("#quickViewPrice");
    const addButton = document.querySelector("#quickViewAdd");

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-quick-view]");
      if (!trigger) {
        return;
      }

      event.preventDefault();
      const productCard = trigger.closest(".product-card");
      const product = productCard && productsById.get(productCard.dataset.productId);

      if (!product) {
        console.error("Could not find product details for the quick view.");
        return;
      }
      if (!modal) {
        console.error("Bootstrap Modal is unavailable; product quick view could not open.");
        return;
      }

      title.textContent = product.name;
      image.src = product.image;
      image.alt = product.name;
      description.textContent = product.description;
      price.textContent = money.format(product.price);
      addButton.dataset.productId = product.id;
      addButton.setAttribute("aria-label", `Add ${product.name} to your cart`);
      modal.show();
    });

  }

  function initializeNavigation() {
    const menu = document.querySelector("#mainMenu");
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

  function initializeNewsletterForm() {
    const form = document.querySelector("#newsletterForm");
    const input = document.querySelector("#newsletter-email");
    const message = document.querySelector("#newsletterMessage");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      message.classList.remove("error");

      if (!input.value.trim()) {
        message.textContent = "Please enter your email address.";
        message.classList.add("error");
        input.focus();
        return;
      }

      if (!input.validity.valid) {
        message.textContent = "Please enter a valid email address.";
        message.classList.add("error");
        input.focus();
        return;
      }

      message.textContent = "Thank you! Your email is ready, but this demo does not send it to a server.";
      form.reset();
      showToast("Thank you! No data was sent to a server.");
    });
  }

  initializeCategoryCarousel();
  initializeProductSearch();
  initializeShoppingCart();
  initializeWishlist();
  initializeProductQuickView();
  initializeNavigation();
  initializeNewsletterForm();
})();
