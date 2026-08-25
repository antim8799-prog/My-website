let categories = []
let products = []
let currentUser = {

    name: "",
    email: "",
    phone: "",
    address: ""

}


//global variables

let recentlyViewed = []
let filterProducts = []
let cart = []
let orders = []
let currentOrderSteps = 1;






async function loadData() {
    // try and catch error ko manage karne mi help karta hai 
    try {
        const response = await fetch("data.json")
        if (!response.ok) {
            throw new Error("Failed to load data")
        }
        const data = await response.json()
        const usedCategoryIds = new Set()
        categories = data.categories.map((category, index) => {
            const id = getUniqueCategoryId(category.id, category.name, index, usedCategoryIds)
            usedCategoryIds.add(id)
            return { ...category, id }
        })
        products = data.products.map(product => ({
            ...product,
            category: getCategoryId(product.category)
        }))

        // Allow a category-only entry in data.json to behave like a product.
        categories.forEach((category, index) => {
            if (category.isRecentlyViewed || products.some(product => product.category === category.id)) return

            products.push({
                id: `category-product-${index}`,
                name: category.name,
                brand: category.brand || "VaishHub",
                category: category.id,
                price: category.price || 0,
                originalPrice: category.originalPrice || category.price || 0,
                discount: category.discount || 0,
                rating: category.rating || 0,
                description: category.description || "Discover this product.",
                image: category.image,
                colors: category.colors || [],
                sizes: category.sizes || [],
                inStock: category.inStock !== false
            })
        })

        //initializeApp()
    } catch (error) {
        console.error("Error loading data:", error)
        document.body.innerHTML = '<div style="text-align:center; margin-top: 50px;"><h2>Error loading data. Please refresh the page.</h2></div>'
    }
}

function getUniqueCategoryId(categoryId, categoryName, index, usedCategoryIds) {
    const baseId = categoryId || categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    if (!usedCategoryIds.has(baseId)) return baseId

    return `${baseId}-${index}`
}

function getCategoryId(categoryId) {
    const category = categories.find(item => item.id === categoryId)
    return category ? category.id : categoryId
}

function initializeApp() {
    loadUserData();
    loadCartData();
    loadOrdersData();
    loadRecentlyViewedData();


    filterProducts = products;
    document.getElementById("categoryTitle").textContent = "All Products";
    populateFilters();
    renderProducts();
    renderCategories();
    showPage("category");
}

// add event listener se data load ho jata 
document.addEventListener("DOMContentLoaded", async function () {
    await loadData();
    initializeApp()
})

function showPage(pageId) {
    const pages = document.querySelectorAll(".page")
    pages.forEach(page => page.classList.add("hidden"))

    const targetPage = document.getElementById(pageId + "Page")
    if (targetPage) {
        targetPage.classList.remove("hidden")
    }

    if (pageId === "home") {
        document.getElementById("categoryPage").classList.remove("hidden")
    }

    switch (pageId) {
        case "home":
            renderCategories()
            break
        case "cart":
            renderCart()
            break
        case "orders":
            renderOrders()
            break;
        case "account":
            loadUserAccountPage()
            break;
    }
}

function toggleSidebar() {
    const sidebar = document.querySelector(".sidebar")
    const overlay = document.querySelector(".sidebar-overlay")

    sidebar.classList.toggle("active")
    overlay.classList.toggle("active")
}

function searchProducts() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();
    if (searchTerm.trim() === "") return;

    filterProducts = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.brand.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm)

    );

    document.getElementById("categoryTitle").textContent = `Search
    results for "${searchTerm}"`;
    populateFilters();
    renderProducts();
    showPage("category")

}


// kux cases mi hm teacher se answer sunne ke baad bhi apna answer likhne ki koshis karte hai jo dimak mi feed hote hai due to frequently using jabki answer teacher ka correct hota hai
// example = searchterm , seacrhItem

function renderCategories() {
    const categoryGrid = document.getElementById("categoryGrid")
    categoryGrid.innerHTML = "";

    categories.forEach(category => {
        const categoryCard = document.createElement("div");
        categoryCard.className = "category-card"
        categoryCard.onclick = () => showCategory(category.id)

        let cardContent = `
            <img src="${category.image}" alt="${category.name}">
            <div class="category-card-content">
                <h3>${category.name}</h3>
                <p>${category.description}</p>`

        if (category.isRecentlyViewed) {
            if (recentlyViewed.length === 0) {
                cardContent += '<p><em>No recently viewed products</em></p>'
            } else {
                cardContent += `<p>You have ${recentlyViewed.length} recently viewed items</p>`
            }
        }

        cardContent += `
                <a href="#" class="category-btn">View Products</a>
            </div>
            `;

        categoryCard.innerHTML = cardContent
        categoryGrid.appendChild(categoryCard)
    })
}

function showCategory(categoryId) {
    if (categoryId === "recently-viewed") {
        filterProducts = products.filter(product => recentlyViewed.includes(product.id))
        document.getElementById("categoryTitle").textContent = "Recently Viewed Products"
    } else {
        filterProducts = products.filter(product => product.category === categoryId)
        const category = categories.find(cat => cat.id === categoryId)

        document.getElementById("categoryTitle").
            textContent = category.name


    }

    populateFilters();
    renderProducts()
    showPage("category")
}

function populateFilters() {
    const brandFilter = document.getElementById("brandFilter")
    const brands = [...new Set(filterProducts.map(product => product.brand))]

    brandFilter.innerHTML = '<option value="">All Brands</option>';
    brands.forEach(brand => {
        const option = document.createElement("option")
        option.value = brand;
        option.textContent = brand;
        brandFilter.appendChild(option)

    })

}

function applyFilters() {
    const sortBy = document.getElementById("sortBy").value;
    const maxPrice = parseInt(document.getElementById("priceRange").value)
    const selectedBrand = document.getElementById("brandFilter").value


    document.getElementById("priceValue").textContent = "₹" + maxPrice;

    let filter = filterProducts.filter(product => {
        if (product.price > maxPrice) return false;
        if (selectedBrand && product.brand !== selectedBrand)
            return false;


        return true;
    })

    switch (sortBy) {

        case "price-low":
            filter.sort((a, b) => a.price - b.price)
            break;
        case "price-high":
            filter.sort((a, b) => b.price - a.price)
            break;

        case "rating":
            filter.sort((a, b) => b.rating - a.rating)
            break;
        default:
            break;
    }

    renderProducts(filter);

}

function renderProducts(products = filterProducts) {
    const productGrid = document.getElementById("productGrid")
    productGrid.innerHTML = "";

    if (products.length === 0) {
        productGrid.innerHTML = '<p>No products found matching your criteria.</p>';
        return

    }

    products.forEach(product => {
        const productCard = document.createElement("div");
        productCard.className = "product-card";

        productCard.onclick = () => showProduct(product.id)

        productCard.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
        <div class="product-card-content">
            <div class="product-brand">${product.brand}</div>
            <h3>${product.name}</h3>
            <div class="product-rating">
            ${"★".repeat(Math.floor(product.rating))}${"☆".repeat(5 - Math.floor(product.rating))}
              ${product.rating}
            </div>
            
            <div class="product-price">
            
            <span class="current-price">${product.price}</span>
            <span class="original-price">${product.originalPrice}</span>
            <span class="discount">${product.discount}% OFF</span>
            </div>
            </div>
            `;


        productGrid.appendChild(productCard);

    });

}

function showProduct(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return


    if (!recentlyViewed.includes(productId)) {
        recentlyViewed.unshift(productId);
        if (recentlyViewed.length > 10) {
            recentlyViewed.pop()
        }
        saveRecentlyViewed()
    }
    const productDetail = document.getElementById("productDetail");
    const deliveryDate = new Date()
    deliveryDate.setDate(deliveryDate.getDate() + 7)

    productDetail.innerHTML = `
    <div>
    <img src="${product.image}" alt="${product.name}"
    class="product-image">
    </div>
    <div class="product-info">
    <h1>${product.name}</h1>
    <div class="brand">${product.brand}</div>
    <div class="product-rating">
       ${"★".repeat(Math.floor(product.rating))}${"☆".repeat(5 - Math.floor(product.rating))}
              ${product.rating}/5

    </div>
    <div class="product-price">
        <span class="current-price">₹${product.price}</span>
        <span class="original-price">₹${product.originalPrice}</span>
        <span class="discount">₹${product.discount}% OFF</span>
        </div>
        <div class="discription">${product.description}</div>

        <div class="product-option">
        ${product.colors.length > 0 ? `
            <div class="option-group">
            <label> Color:</label>
            <select id="selectedColor">
              ${product.colors.map(color =>
        `<option value="${color}">${color}</option>`

    ).join("")}
            </select>
            </div>
            
            `: " "}

            ${product.sizes.length > 0 ? `
            <div class="option-group">
            <label> Size:</label>
            <select id="selectedSize">
              ${product.sizes.map(size =>
        `<option value="${size}">${size}</option>`

    ).join("")}
            </select>
            </div>
            
            `: " "}
     </div>

  <div class="address-section">
  <h3>Delivery Address</h3>
    ${currentUser.address ? `
    <p>${currentUser.address}</p>
    <button class="btn-secondary"
    onclick="showPage('account')">Change Address</button>
    
    ` : `
    <p>No address added</p>
    <button class="btn-secondary"
    onclick="showPage('account')">Add Address</button>
    `}
    </div>

    <div class="delivery-info">
    <h4>Delivery Information</h4>
    <p>🗓️Delivery by ${deliveryDate.
            toLocaleDateString()}</p>
    <p>🫴 10 days return policy </p>
    <p>💰 Cash on delivery available</p>
    </div>

   <div class="product-actions">
         <button class="btn-primary" onclick="addToCart
         (${product.id})">Add to Cart</button>
         <button class="btn-secondary" onclick="buyNow
         (${product.id})">Buy Now</button>
         </div>
         </div>




    `;

    showPage("product")
}

function buyNow(productId) {
    if (!addToCart(productId, false)) return;
    proceedToCheckout()

}

function validateName(name) {
    const nameRegex = /^[a-zA-Z\s]{2,50}$/;
    return nameRegex.test(name.trim());
}

function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());


}

function validatePhone(phone) {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone.trim());


}

function addToCart(productId, incrementExisting = true) {
    const product = products.find(p => p.id === productId)
    if (!product) return false;

    const selectedColor = document.getElementById("selectedColor")?.value || " ";
    const selectedSize = document.getElementById("selectedSize")?.value || " ";

    const existingItem = cart.find(items =>
        items.id === product.id &&
        items.color === selectedColor &&
        items.size === selectedSize
    )

    if (existingItem) {
        if (incrementExisting) {
            existingItem.quantity += 1;
        }

    }
    else {
        cart.push({
            //schema
            id: productId,
            name: product.name,
            brand: product.brand,
            price: product.price,
            originalPrice: product.originalPrice,
            discount: product.discount,
            image: product.image,
            color: selectedColor,
            size: selectedSize,
            quantity: 1

        })
    }

    updateCartCount();
    saveCartData()
    alert("Product added to cart Successfully! Faaahn🥳")
    return true;

}
function renderCart() {
    const cartItems = document.getElementById("cartItems");
    const cartSummary = document.getElementById("cartSummary");

    if (cart.length === 0) {
        cartItems.innerHTML = `<p>Your cart is empty. <a href="#" 
        onclick="showPage('home')">Continue Shopping </a></p>`;
        cartSummary.innerHTML = '';
        return;

    }

    cartItems.innerHTML = '';
    let totalOriginal = 0;
    let totalDiscounted = 0;

    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        const itemOriginalTotal = item.originalPrice * item.quantity;
        totalOriginal += itemOriginalTotal;
        totalDiscounted += itemTotal;

        const cartItem = document.createElement("div");
        cartItem.className = "cart-item";
        cartItem.innerHTML = `
        <img src="${item.image}" alt="${item.name}">
        <div class="cart-item-details">
        <h3>${item.name}</h3>
        <div class="product-brand">${item.brand}</div>
        ${item.color ? `<p>Color: ${item.color}</p>` : ""}
         ${item.size ? `<p>Size: ${item.size}</p>` : ""}
          <div class="product-price">
          <span class="current-price">₹${item.price}</span>
          <span class="original-price">₹${item.originalPrice}</span>
          <span class="discount">₹${item.discount}% OFF</span>
          </div>
          <div class="quantity-controls">
          <button class="quantity-btn"
          onclick="updateQuantity(${index}, -1)">-</button>
          <input type ="number" class="quantity-input" value="${item.quantity}
        " min="1"
        onchange="updateQuantity(${index},0,this.value)">
        <button class="quantity-btn"
        onclick="updateQuantity(${index}, 1)">+</button>
        </div>

        <p> Total: ₹${itemTotal}</p>
        </div>
        <button class="btn-secondary" onclick="removeFromCart(${index})
        ">Remove</button>

        `;
        cartItems.appendChild(cartItem)


    })

    const deliveryCharges = totalDiscounted > 500 ? 0 : 50;
    const finalTotal = totalDiscounted + deliveryCharges;

    cartSummary.innerHTML = `
    <h3>Price Details </h3>
    <div class= "summary-row">
    <span>Total MRP:</span>
    <span>₹${totalOriginal}</span>
    </div>
    <div class= "summary-row">
    <span>Total MRP:</span>
    <span>₹${totalOriginal - totalDiscounted}</span>
    </div>
    <div class= "summary-row">
    <span>Delivery Charges:</span>
    <span>${deliveryCharges === 0 ? "FREE" : "₹" + deliveryCharges}</span>
    </div>
    

    <div class= "summary-divider"></div>
    <div class="summary-row summary-total">
    <span>Total amount:</span>
    <span>₹${finalTotal}</span>
    </div>

    <button class="btn-primary" onclick="proceedToCheckout()"
    style="width:100%; margin-top:20px;">
    Place Order
    </button>
    `
}

function updateQuantity(index, change, newValue = null) {
    if (newValue !== null) {
        cart[index].quantity = Math.max(1, parseInt(newValue) || 1)
    }
    else {
        cart[index].quantity = Math.max(1, cart[index].quantity + change)
    }
    updateCartCount();
    saveCartData();
    renderCart()
}
///2
function renderOrderSteps() {
    const ordersteps = document.getElementById("orderSteps");

    if (currentOrderSteps === 1) {
        if (!currentUser.name || !currentUser.phone || !currentUser.address) {

            ordersteps.innerHTML = `
<div class="order-form">
<h2>Step 1: Enter Your Details</h2>
<div class="form-group">
<label for="orderName">Name:</label>
<input type="text" id="orderName" value="${currentUser.name}" 
placeholder="Enter your name">
</div>
<div class="form-group">
<label for="orderPhone">Phone Number:</lable>
<input type="tel" id="orderPhone" value="${currentUser.phone}"
 placeholder="Enter your phone number">
 </div>
 <div class="form-group">
 <label for="orderAddress">Address:</label>
 <textarea id="orderAddress" placeholder="Enter your Address">
 ${currentUser.address}</textarea>
 </div>
<button class=btn-primary" onclick="saveOrderDetails()"
>Continue to Summary</button>
</div>
`;

        }

        else {
            currentOrderSteps = 2;
            renderOrderSteps()
        }
    }
    else if (currentOrderSteps === 2) {
        const cartTotal = cart.reduce((total, item) => total + (item.
            price * item.quantity), 0)
        const deliveryCharges = cartTotal > 500 ? 0 : 50;
        const finalTotal = cartTotal + deliveryCharges;

        let cartItemsHTML = '';
        cart.forEach(item => {
            cartItemsHTML += `
                <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                <h3>${item.name}</h3>
                <div class="product-brand">${item.brand}</div>
                ${item.color ? `<p>Color: ${item.color}<p>` : ""}
                ${item.size ? `<p>Size: ${item.size}<p>` : ""}
                <p>Quantity: ${item.quantity}</p>
                <p>Price: ₹${item.price * item.quantity}</p>
                </div>
                </div>
                 `
        })

        ordersteps.innerHTML = `
            <div class="oreder-form">
            <h2>Step 2: Order summary</h2>
            <div class="address-section">
            <h3>Delivery Address</h3>
            <p><strong>${currentUser.name}</strong></p>
            <p>${currentUser.phone}</p>
            <p>${currentUser.address}</p>
           </div>

           <h3>Order Items</h3>
           ${cartItemsHTML}

           <div class="cart-summary">
           <div class="summary-row">
             <span> Items Total:</span>
             <span> ₹${cartTotal}</span>
             </div>
             
            
           <div class="summary-row">
             <span> Delivery Charges:</span>
             <span> ₹${deliveryCharges === 0 ? "FREE" : "₹" +
                deliveryCharges}</span>
             </div>
             

             <div class="summary-divider"></div>
           <div class="summary-row summary-total">
             <span> Total Amount:</span>
             <span> ₹${finalTotal}</span>
             </div>
             </div>
             
            <button class="btn-primary"
            onclick="proceedToPayment()">Proceed to Payment</button>
            </div>
            
            `;
    }

    else if (currentOrderSteps === 3) {

        ordersteps.innerHTML = `

        <div class="order-form">
        <h2>Step 3:Payment</h2>
        <div class="payment-options">
        <div class="payment-option">
        <input type="radio" id="upi"
        name="payment" value="upi">
        <label for="upi">UPI Payment</label>
  </div>

   <div class="payment-option">
        <input type="radio" id="card"
        name="payment" value="card">
        <label for="card">Credit/Debit Card</label>
  </div>

   <div class="payment-option">
        <input type="radio" id="cod"
        name="payment" value="cod" checked>
        <label for="cod">Cash on Delivery</label>
  </div>
  </div>

  <button class="btn-primary" onclick="placeOrder()">
  Place Order
  </button>
  </div>

`
    }

}

function saveOrderDetails() {
    const name = document.getElementById("orderName").value.trim()
    const phone = document.getElementById("orderPhone").value.trim()
    const address = document.getElementById("orderAddress").value.trim()

    if (!name || !phone || !address) {
        alert("Please fill all required fields")
        return;
    }

    if (!validateName(name)) {
        alert('Please enter a valid name 2-50 characters, letters only.');
        return
    }
    if (!validatePhone(phone)) {
        alert('Please enter a valid 10-digit phone number. ');
        return
    }


    currentUser.name = name;
    currentUser.phone = phone;
    currentUser.address = address;
    saveUserData();

    currentOrderSteps = 2;
    renderOrderSteps()
}

function proceedToPayment() {
    currentOrderSteps = 3;
    renderOrderSteps()
}

function placeOrder() {
    const paymentMethod = document.querySelector('input[name="payment"]:checked')?.value

    if (!paymentMethod) {
        alert("Please select a payment method.")
        return;
    }

    const orderId = "ORD" + Date.now();
    const orderDate = new Date()
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 7)

    const order = {
        id: orderId,
        items: [...cart],
        total: cart.reduce((total, item) => total + (item.price * item.
            quantity), 0),
        deliveryCharges: cart.reduce((total, item) => total + (item.
            price + item.quantity), 0) > 500 ? 0 : 50,
        paymentMethod: paymentMethod,
        orderDate: orderDate,
        deliveryDate: deliveryDate,
        status: "confirmed",
        address: currentUser.address,
        phone: currentUser.phone,
        name: currentUser.name

    };

    orders.push(order)
    saveOrdersData();

    cart = []
    updateCartCount();
    saveCartData();

    document.getElementById("orderSteps").innerHTML = `
<div class="order-success">
<h1>🥳 Order Placed Successfully! </h1>
<p>Your order ID is :<strong>${orderId}</strong></p>
<p>Expected delivery: ${deliveryDate.toLocaleDateString()}</p>
<button class="btn-primary" onclick="showPage('orders')">View
My Orders</button>
<button class="btn-secondary" onclick="showPage('home')"
">Continue Shopping</button>
</div>

`;


}

function renderOrders() {
    const ordersList = document.getElementById("ordersList")

    if (orders.length === 0) {
        ordersList.innerHTML = `<p>No orders found. <a href="#"
        onclick="showPage('home')">Start shopping</a></p>`;
        return;


    }


    ordersList.innerHTML = '';

    const sortedOrders = [...orders].sort((a, b) => new Date(b.orderDate)
        - new Date(a.orderDate))

    sortedOrders.forEach(order => {
        const currentDate = new Date();
        const isDelivered = currentDate > order.deliveryDate;

        const orderDiv = document.createElement("div")
        orderDiv.className = "order-card";

        let orderItemsHTML = "";
        order.items.forEach(item => {
            orderItemsHTML += `
                <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-details">
                <h3>${item.name}</h3>
                <div class="product-brand">${item.brand}</div>
                ${item.color ? `<p>Color: ${item.color}<p>` : ""}
                ${item.size ? `<p>Size: ${item.size}<p>` : ""}
                <p>Quantity: ${item.quantity}</p>
                <p>Price: ₹${item.price * item.quantity}</p>
                </div>
                </div>
                
                `;
        })


        orderDiv.innerHTML = `
            <div class="order-header" onclick="toggleOrderDetails('${order.id}')">
          <div class="order-summary">
          <h3>Order ID:${order.id}</h3>
          <span class="status-badge  ${isDelivered ? "delivered" :
                "on-way"}">
            ${isDelivered ? "Delivered" : "On the way"}
            </span>
            </div>
            <div class="order-meta">
            <p><strong>Order Date:</strong>${order.orderDate.
                toLocaleDateString()}</p>
                <p><strong>Total:</strong>₹${order.total + order.deliveryCharges}</p>
                    <p><strong>Items:</strong>${order.items.length} item${order.items.length > 1 ? "s" : ""}</p>
                    <div>
                    <div class="dropdown-arrow">
                    <span class="arrow-icon">❤️ </span>
                    </div>
                    </div>

                    <div class="order-details" id="details-${order.id}"
                    style="display: none;">
                    <div class="order-info">
                    <p><strong>Delivery Date:</strong> ${order.
                deliveryDate.toLocaleDateString()}</p>
                        <p><strong>Payment Method:</strong> ${order.
                paymentMethod.toUpperCase()}</p>

                            <div class="address-section">
                            <h4>Delivery Address:</h4>
                            <p>${order.name}</p>
                            <p>${order.phone}</p>
                            <p>${order.address}</p>
                            </div>

                            <h4>Order Items:</h4>
                            ${orderItemsHTML}

                            <div class="cart-summary">
                            <div class="summary-row">
                            <span>Items Total:</span>
                            <span>${order.total}</span>
                            </div>
                       
                             <div class="summary-row">
                    <span>Delivery Charges::</span>
                            <span>${order.deliveryCharges === 0 ? "FREE" :
                "₹" + order.deliveryCharges}</span>
                            </div>


                             <div class="summary-divider"></div>
                         <div class="summary-row summary-total">
                            <span>Total Paid:</span>
                            <span>₹${order.total + order.deliveryCharges}</span>
                            </div>
                          </div>
                          </div>
                          </div>
                        
          `;

        ordersList.appendChild(orderDiv);

    });

}

function toggleOrderDetails(orderId) {
    const detailsDiv = document.getElementById(`details-${orderId}`)
    const arrowIcon = detailsDiv.previousElementSibling.querySelector
        (".arrow-icon")

    if (detailsDiv.style.display === "none") {
        detailsDiv.style.display = "block";
        arrowIcon.style.transform = "rotate(180deg)"
    }
    else {
        detailsDiv.style.display = "none";
        arrowIcon.style.transform = "rotate(0deg)"
    }

}


function saveOrdersData() {
    localStorage.setItem("ordersData", JSON.stringify(orders))
}


function saveUserData() {
    localStorage.setItem("userData", JSON.stringify(currentUser))
}

function loadUserAccountPage() {
    document.getElementById("userName").value = currentUser.name ||
        "";
    document.getElementById("userEmail").value = currentUser.email ||
        "";
    document.getElementById("userPhone").value = currentUser.phone ||
        "";
    document.getElementById("userAddress").value = currentUser.address ||
        "";

}

function saveUserInfo() {
    const name = document.getElementById("userName").value.trim()
    const email = document.getElementById("userEmail").value.trim()

    const phone = document.getElementById("userPhone").value.trim()

    const address = document.getElementById("userAddress").value.trim()



    if (name && !validateName(name)) {
        alert('Please enter a valid name 2-50 characters, letters only.');
        return
    }
    if (phone && !validatePhone(phone)) {
        alert('Please enter a valid 10-digit phone number. ');
        return
    }
    if (email && !validateEmail(email)) {
        alert('Please enter a valid email address.');
        return
    }


    currentUser.name = name;
    currentUser.email = email;
    currentUser.phone = phone;
    currentUser.address = address;


    saveUserData()
    alert("Information saved successfully! Faaahnn")
}



function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartCount();
    saveCartData();
    renderCart();

}

function proceedToCheckout() {
    currentOrderSteps = 1;
    showPage('order');
    renderOrderSteps()

}



function updateCartCount() {
    const cartCount = cart.reduce((total, item) => total + item.
        quantity, 0)
    document.getElementById("cartCount").textContent = cartCount
}

function saveCartData() {
    localStorage.setItem("cartData", JSON.stringify
        (cart))
}

//////
function saveRecentlyViewed() {
    localStorage.setItem("recentlyViewed", JSON.stringify(recentlyViewed))
}

function loadUserData() {
    const userData = localStorage.getItem("userData")
    if (userData) {
        currentUseruser = JSON.parse(userData)
    }

}


function loadCartData() {
    const ordersData = localStorage.getItem("cartData")
    if (cartData) {
        cart = JSON.parse(cartData)
        updateCartCount()
    }
}

function loadOrdersData() {
    const ordersData = localStorage.getItem("ordersData")
    if (ordersData) {
        orders = JSON.parse(ordersData)
    }

}
function loadRecentlyViewed() {
    const recentlyViewedData = localStorage.getItem("recenlyViewedData")
    if (recentlyViewedData) {
        recentlyViewed = JSON.parse(recentlyViewedData)
    }
}











function savedRecentlyViewed() {
    localStorage.setItem("recentlyViewed", JSON.stringify
        (recentlyViewed))
}













