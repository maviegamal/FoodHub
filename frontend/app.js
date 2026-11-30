const { useState, useEffect } = React;


/*
    API Helper (communicate with DJANGO)
*/

let csrfToken = "";

async function api(path, { method = "GET", body, form } = {}) {

    const headers = {};
    let payload;

    if (form) {
        payload = form;
    }

    else if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    if (method !== "GET") {
        headers["X-CSRFToken"] = csrfToken;
    }

    const response = await fetch(path, {
        method,
        headers,
        body: payload,
        credentials: "same-origin"
    });

    let data = {};

    try {
        data = await response.json();
    }

    catch (e) {
        data = {};
    }

    if (data.csrfToken) {
        csrfToken = data.csrfToken;
    }

    if (!response.ok) {

        const err = new Error(data.error || "Something went wrong. Please try again.");
        err.fields = data.fields || {};
        err.status = response.status;
        throw err;

    }

    return data;

}

const money = (value) => "$" + Number(value).toFixed(2);

const formatDate = (value) => new Date(value).toLocaleString();

const STATUS_COLORS = {
    pending: "secondary",
    preparing: "info",
    out_for_delivery: "primary",
    delivered: "success",
    cancelled: "danger"
};

const STATUS_LABELS = {
    pending: "Pending",
    preparing: "Preparing",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    cancelled: "Cancelled"
};


/*
   ---------------Small Shared Components------------------
*/

function Field({ label, name, type = "text", value, onChange, error, autoComplete, children }) {

    return (

        <div className="mb-3">

            <label className="form-label fw-bold" htmlFor={name}>
                {label}
            </label>

            <div className="input-group has-validation">

                <input
                    id={name}
                    name={name}
                    type={type}
                    className={"form-control form-control-lg" + (error ? " is-invalid" : "")}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                />

                {children}

                {error && (
                    <div className="invalid-feedback">
                        {error}
                    </div>
                )}

            </div>

        </div>

    );

}


function StatusBadge({ status }) {

    return (
        <span className={"badge text-bg-" + (STATUS_COLORS[status] || "secondary")}>
            {STATUS_LABELS[status] || status}
        </span>
    );

}


function Toast({ toast }) {

    if (!toast) {
        return null;
    }

    return (
        <div className="toast-box">
            <div className={"alert shadow alert-" + toast.type}>
                {toast.text}
            </div>
        </div>
    );

}


/*
   ------------ Navbar ---------------
*/

function Navbar({ setPage, user, cartCount, onLogout }) {

    const isAdmin = user && user.role === "admin";

    return (

        <nav className="navbar navbar-expand-lg navbar-dark sticky-top">

            <div className="container">

                <button
                    className="navbar-brand btn btn-link text-decoration-none"
                    onClick={() => setPage("home")}
                >
                    🍔 FoodHub
                </button>

                <button
                    className="navbar-toggler"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#navbarNav"
                >
                    <span className="navbar-toggler-icon"></span>
                </button>

                <div className="collapse navbar-collapse" id="navbarNav">

                    <ul className="navbar-nav ms-auto align-items-lg-center">

                        <li className="nav-item">
                            <button
                                className="nav-link btn"
                                onClick={() => setPage("home")}
                            >
                                Home
                            </button>
                        </li>

                        <li className="nav-item">
                            <button
                                className="nav-link btn"
                                onClick={() => setPage("menu")}
                            >
                                Menu
                            </button>
                        </li>

                        {user && !isAdmin && (

                            <>

                                <li className="nav-item">
                                    <button
                                        className="nav-link btn"
                                        onClick={() => setPage("cart")}
                                    >
                                        Cart 🛒
                                        {cartCount > 0 && (
                                            <span className="badge rounded-pill bg-warning text-dark ms-1 nav-badge">
                                                {cartCount}
                                            </span>
                                        )}
                                    </button>
                                </li>

                                <li className="nav-item">
                                    <button
                                        className="nav-link btn"
                                        onClick={() => setPage("orders")}
                                    >
                                        My Orders
                                    </button>
                                </li>

                            </>

                        )}

                        {isAdmin && (

                            <li className="nav-item">
                                <button
                                    className="nav-link btn"
                                    onClick={() => setPage("admin")}
                                >
                                    Dashboard
                                </button>
                            </li>

                        )}

                        {!user && (

                            <>

                                <li className="nav-item">
                                    <button
                                        className="nav-link btn"
                                        onClick={() => setPage("login")}
                                    >
                                        Login
                                    </button>
                                </li>

                                <li className="nav-item">
                                    <button
                                        className="btn btn-warning ms-lg-2"
                                        onClick={() => setPage("signup")}
                                    >
                                        Sign Up
                                    </button>
                                </li>

                            </>

                        )}

                        {user && (

                            <>

                                <li className="nav-item">
                                    <span className="nav-user">
                                        {isAdmin ? "👑 " : "👤 "}{user.username}
                                    </span>
                                </li>

                                <li className="nav-item">
                                    <button
                                        className="nav-link btn"
                                        onClick={onLogout}
                                    >
                                        Logout
                                    </button>
                                </li>

                            </>

                        )}

                    </ul>

                </div>

            </div>

        </nav>

    );

}


/* *****Food Card - Phase 2 ***** */

function FoodCard({ food, addToCart, isAdmin }) {

    return (

        <div className="col-lg-4 col-md-6 mb-4">

            <div className="card food-card shadow-sm">

                <img
                    src={food.image}
                    className="food-image"
                    alt={food.name}
                />

                <div className="card-body">

                    <h5 className="card-title fw-bold">
                        {food.name}
                    </h5>

                    <p className="text-muted">
                        {food.cuisine}
                    </p>

                    <p>
                        {food.description}
                    </p>

                    <div className="d-flex justify-content-between align-items-center">

                        <span className="fw-bold text-warning fs-5">
                            {money(food.price)}
                        </span>

                        {Number(food.rating) > 0 && (
                            <span>
                                ⭐ {food.rating}
                            </span>
                        )}

                    </div>

                    {!isAdmin && (

                        <button
                            className="btn btn-warning w-100 mt-3"
                            onClick={() => addToCart(food)}
                        >
                            Add To Cart 🛒
                        </button>

                    )}

                </div>

            </div>

        </div>

    );

}


/* *****Home - Phase 1 ***** */

function Home({ setPage }) {

    return (

        <>

            <section className="hero">

                <div className="container">

                    <div className="hero-content">

                        <p className="text-warning fw-bold">
                            WELCOME TO FOODHUB
                        </p>

                        <h1 className="hero-title">
                            Delicious Food
                            <br />
                            Made With Love ❤️
                        </h1>

                        <p className="hero-text my-4">
                            Discover delicious meals made with
                            fresh ingredients and amazing flavors.
                        </p>

                        <button
                            className="btn btn-warning btn-lg px-4"
                            onClick={() => setPage("menu")}
                        >
                            Explore Menu
                        </button>

                    </div>

                </div>

            </section>


            <section className="container py-5">

                <div className="text-center mb-5">

                    <h2 className="section-title">
                        Why Choose Us?
                    </h2>

                    <p className="text-muted">
                        Everything you need for a perfect meal.
                    </p>

                </div>


                <div className="row g-4">

                    <div className="col-md-4">
                        <div className="feature-card">

                            <div className="feature-icon">🥗</div>

                            <h4>Fresh Ingredients</h4>

                            <p className="text-muted">
                                We use fresh and high-quality ingredients.
                            </p>

                        </div>
                    </div>


                    <div className="col-md-4">
                        <div className="feature-card">

                            <div className="feature-icon">👨‍🍳</div>

                            <h4>Expert Chefs</h4>

                            <p className="text-muted">
                                Delicious meals prepared by professional chefs.
                            </p>

                        </div>
                    </div>


                    <div className="col-md-4">
                        <div className="feature-card">

                            <div className="feature-icon">🚀</div>

                            <h4>Fast Delivery</h4>

                            <p className="text-muted">
                                Your favorite meals delivered quickly.
                            </p>

                        </div>
                    </div>

                </div>

            </section>

        </>

    );

}


/* ***Menu - Phase 2 ***** */

function Menu({ foods, loading, error, addToCart, isAdmin }) {

    const [search, setSearch] = useState("");

    const [category, setCategory] = useState("All");


    const categories = [
        "All",
        ...new Set(foods.map(food => food.cuisine))
    ];


    const filteredFoods = foods.filter(food => {

        const searchMatch = food.name
            .toLowerCase()
            .includes(search.toLowerCase());

        const categoryMatch =
            category === "All" || food.cuisine === category;

        return searchMatch && categoryMatch;

    });


    return (

        <section className="container py-5">

            <div className="text-center mb-5">

                <h1 className="section-title">
                    Our Menu 🍔
                </h1>

                <p className="text-muted">
                    Choose your favorite meal.
                </p>

            </div>


            <div className="row mb-4">

                <div className="col-md-7 mb-3">

                    <input
                        type="text"
                        className="form-control form-control-lg"
                        placeholder="Search food..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                </div>


                <div className="col-md-5 mb-3">

                    <select
                        className="form-select form-select-lg"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >

                        {categories.map(item => (

                            <option key={item} value={item}>
                                {item}
                            </option>

                        ))}

                    </select>

                </div>

            </div>


            {loading && (

                <div className="loading">

                    <div
                        className="spinner-border text-warning"
                        role="status"
                    >
                    </div>

                </div>

            )}


            {error && (

                <div className="alert alert-danger">
                    {error}
                </div>

            )}


            {!loading && !error && (

                <div className="row">

                    {filteredFoods.map(food => (

                        <FoodCard
                            key={food.id}
                            food={food}
                            addToCart={addToCart}
                            isAdmin={isAdmin}
                        />

                    ))}

                    {filteredFoods.length === 0 && (
                        <p className="text-center text-muted">
                            No meals found.
                        </p>
                    )}

                </div>

            )}

        </section>

    );

}



// **** Login & Signup*****

function AuthPage({ mode, setPage, onAuth }) {

    const isLogin = mode === "login";

    const [form, setForm] = useState({
        identifier: "",
        username: "",
        email: "",
        password: "",
        confirm: ""
    });

    const [errors, setErrors] = useState({});

    const [message, setMessage] = useState("");

    const [busy, setBusy] = useState(false);

    const [showPassword, setShowPassword] = useState(false);


    const update = (e) => {

        setForm({ ...form, [e.target.name]: e.target.value });

        setErrors({ ...errors, [e.target.name]: "" });

    };


    /* Quick checks in the browser*/

    const validate = () => {

        const found = {};

        if (isLogin) {

            if (!form.identifier.trim()) {
                found.identifier = "Enter your username or email.";
            }

            if (!form.password) {
                found.password = "Enter your password.";
            }

            return found;

        }

        if (!/^[A-Za-z0-9_.]{3,30}$/.test(form.username)) {
            found.username = "Use 3-30 letters, numbers, dots or underscores.";
        }

        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
            found.email = "Enter a valid email address.";
        }

        if (form.password.length < 8) {
            found.password = "Password must be at least 8 characters.";
        }

        if (form.password !== form.confirm) {
            found.confirm = "Passwords do not match.";
        }

        return found;

    };


    const submit = async (e) => {

        e.preventDefault();

        setMessage("");

        const found = validate();

        setErrors(found);

        if (Object.keys(found).length > 0) {
            return;
        }

        setBusy(true);

        try {

            const data = isLogin

                ? await api("/api/auth/login/", {
                    method: "POST",
                    body: {
                        identifier: form.identifier.trim(),
                        password: form.password
                    }
                })

                : await api("/api/auth/signup/", {
                    method: "POST",
                    body: {
                        username: form.username.trim(),
                        email: form.email.trim(),
                        password: form.password,
                        confirm: form.confirm
                    }
                });

            onAuth(data.user);

        }

        catch (err) {

            setErrors(err.fields || {});

            setMessage(err.message);

            setForm({ ...form, password: "", confirm: "" });

        }

        finally {

            setBusy(false);

        }

    };


    return (

        <section className="container auth-wrapper py-5">

            <div className="row justify-content-center w-100">

                <div className="col-lg-5 col-md-8">

                    <div className="auth-card">

                        <div className="text-center mb-4">

                            <h1 className="section-title fs-2">
                                {isLogin ? "Welcome Back 👋" : "Create Account 🍔"}
                            </h1>

                            <p className="text-muted">
                                {isLogin
                                    ? "Login to order your favorite meals."
                                    : "Join FoodHub and start ordering."}
                            </p>

                        </div>


                        {message && (
                            <div className="alert alert-danger" role="alert">
                                {message}
                            </div>
                        )}


                        <form onSubmit={submit} noValidate>

                            {isLogin && (

                                <Field
                                    label="Username or Email"
                                    name="identifier"
                                    value={form.identifier}
                                    onChange={update}
                                    error={errors.identifier}
                                    autoComplete="username"
                                />

                            )}

                            {!isLogin && (

                                <>

                                    <Field
                                        label="Username"
                                        name="username"
                                        value={form.username}
                                        onChange={update}
                                        error={errors.username}
                                        autoComplete="username"
                                    />

                                    <Field
                                        label="Email"
                                        name="email"
                                        type="email"
                                        value={form.email}
                                        onChange={update}
                                        error={errors.email}
                                        autoComplete="email"
                                    />

                                </>

                            )}

                            <Field
                                label="Password"
                                name="password"
                                type={showPassword ? "text" : "password"}
                                value={form.password}
                                onChange={update}
                                error={errors.password}
                                autoComplete={isLogin ? "current-password" : "new-password"}
                            >

                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>

                            </Field>

                            {!isLogin && (

                                <Field
                                    label="Confirm Password"
                                    name="confirm"
                                    type={showPassword ? "text" : "password"}
                                    value={form.confirm}
                                    onChange={update}
                                    error={errors.confirm}
                                    autoComplete="new-password"
                                />

                            )}

                            <button
                                type="submit"
                                className="btn btn-warning btn-lg w-100 mt-2"
                                disabled={busy}
                            >
                                {busy ? "Please wait..." : (isLogin ? "Login" : "Create Account")}
                            </button>

                        </form>


                        <p className="text-center text-muted mt-4 mb-0">

                            {isLogin ? "New to FoodHub? " : "Already have an account? "}

                            <button
                                className="btn btn-link p-0 align-baseline"
                                onClick={() => setPage(isLogin ? "signup" : "login")}
                            >
                                {isLogin ? "Create an account" : "Login"}
                            </button>

                        </p>

                    </div>

                </div>

            </div>

        </section>

    );

}

/* =========================
   Cart - Phase 3
========================= */

function CartPage({ cart, setCart, setPage, notify, onOrderPlaced }) {

    const [form, setForm] = useState({ address: "", phone: "", note: "" });

    const [errors, setErrors] = useState({});

    const [message, setMessage] = useState("");

    const [busy, setBusy] = useState(false);


    const changeQuantity = async (item, quantity) => {

        try {

            if (quantity < 1) {

                const data = await api("/api/cart/items/" + item.food_id + "/", { method: "DELETE" });

                setCart(data.cart);

                return;

            }

            const data = await api("/api/cart/items/" + item.food_id + "/", {
                method: "PUT",
                body: { quantity }
            });

            setCart(data.cart);

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    const removeItem = async (item) => {

        try {

            const data = await api("/api/cart/items/" + item.food_id + "/", { method: "DELETE" });

            setCart(data.cart);

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    const update = (e) => {

        setForm({ ...form, [e.target.name]: e.target.value });

        setErrors({ ...errors, [e.target.name]: "" });

    };


    const placeOrder = async (e) => {

        e.preventDefault();

        setMessage("");

        setBusy(true);

        try {

            await api("/api/orders/", { method: "POST", body: form });

            await onOrderPlaced();

        }

        catch (err) {

            setErrors(err.fields || {});

            setMessage(err.message);

        }

        finally {

            setBusy(false);

        }

    };


    if (cart.items.length === 0) {

        return (

            <section className="container py-5 text-center">

                <h1 className="section-title">
                    Your Cart 🛒
                </h1>

                <p className="text-muted my-4">
                    Your cart is empty. Add a meal from the menu to get started.
                </p>

                <button
                    className="btn btn-warning btn-lg"
                    onClick={() => setPage("menu")}
                >
                    Browse Menu
                </button>

            </section>

        );

    }


    return (

        <section className="container py-5">

            <div className="text-center mb-5">

                <h1 className="section-title">
                    Your Cart 🛒
                </h1>

            </div>


            <div className="row">

                <div className="col-lg-7 mb-4">

                    {cart.items.map(item => (

                        <div className="cart-row shadow-sm" key={item.food_id}>

                            <div className="d-flex align-items-center gap-3">

                                <img
                                    src={item.image}
                                    className="cart-image"
                                    alt={item.name}
                                />

                                <div className="flex-grow-1">

                                    <h5 className="fw-bold mb-1">
                                        {item.name}
                                    </h5>

                                    <span className="text-muted">
                                        {money(item.price)} each
                                    </span>

                                    {!item.available && (
                                        <div className="text-danger small">
                                            No longer available. Remove it to continue.
                                        </div>
                                    )}

                                </div>

                                <div className="text-end">

                                    <div className="btn-group qty-control mb-2">

                                        <button
                                            className="btn btn-outline-secondary"
                                            onClick={() => changeQuantity(item, item.quantity - 1)}
                                        >
                                            −
                                        </button>

                                        <span className="btn btn-light disabled">
                                            {item.quantity}
                                        </span>

                                        <button
                                            className="btn btn-outline-secondary"
                                            onClick={() => changeQuantity(item, item.quantity + 1)}
                                        >
                                            +
                                        </button>

                                    </div>

                                    <div className="fw-bold">
                                        {money(item.line_total)}
                                    </div>

                                    <button
                                        className="btn btn-link text-danger p-0 small"
                                        onClick={() => removeItem(item)}
                                    >
                                        Remove
                                    </button>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>


                <div className="col-lg-5">

                    <div className="panel-card">

                        <h4 className="fw-bold mb-3">
                            Checkout
                        </h4>

                        {message && (
                            <div className="alert alert-danger">
                                {message}
                            </div>
                        )}

                        <form onSubmit={placeOrder} noValidate>

                            <Field
                                label="Delivery Address"
                                name="address"
                                value={form.address}
                                onChange={update}
                                error={errors.address}
                                autoComplete="street-address"
                            />

                            <Field
                                label="Phone"
                                name="phone"
                                type="tel"
                                value={form.phone}
                                onChange={update}
                                error={errors.phone}
                                autoComplete="tel"
                            />

                            <Field
                                label="Note (optional)"
                                name="note"
                                value={form.note}
                                onChange={update}
                                error={errors.note}
                            />

                            <div className="d-flex justify-content-between fs-5 fw-bold my-3">
                                <span>Total</span>
                                <span className="text-warning">{money(cart.total)}</span>
                            </div>

                            <p className="text-muted small">
                                Payment is collected on delivery.
                            </p>

                            <button
                                type="submit"
                                className="btn btn-warning btn-lg w-100"
                                disabled={busy}
                            >
                                {busy ? "Placing order..." : "Place Order"}
                            </button>

                        </form>

                    </div>

                </div>

            </div>

        </section>

    );

}


/* =========================
   My Orders
========================= */

function OrdersPage({ notify }) {

    const [orders, setOrders] = useState([]);

    const [loading, setLoading] = useState(true);


    const load = async () => {

        try {

            const data = await api("/api/orders/");

            setOrders(data.orders);

        }

        catch (err) {

            notify(err.message, "danger");

        }

        finally {

            setLoading(false);

        }

    };


    useEffect(() => {
        load();
    }, []);


    const cancel = async (order) => {

        if (!window.confirm("Cancel order #" + order.id + "?")) {
            return;
        }

        try {

            await api("/api/orders/" + order.id + "/cancel/", { method: "POST" });

            notify("Order cancelled.", "success");

            load();

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    return (

        <section className="container py-5">

            <div className="text-center mb-5">

                <h1 className="section-title">
                    My Orders 📦
                </h1>

            </div>


            {loading && (
                <div className="loading">
                    <div className="spinner-border text-warning" role="status"></div>
                </div>
            )}


            {!loading && orders.length === 0 && (
                <p className="text-center text-muted">
                    You have not placed any orders yet.
                </p>
            )}


            {orders.map(order => (

                <div className="panel-card mb-4" key={order.id}>

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">

                        <div>

                            <h5 className="fw-bold mb-0">
                                Order #{order.id}
                            </h5>

                            <span className="text-muted small">
                                {formatDate(order.created_at)}
                            </span>

                        </div>

                        <StatusBadge status={order.status} />

                    </div>

                    <ul className="list-unstyled my-3">

                        {order.items.map((item, index) => (

                            <li className="d-flex justify-content-between" key={index}>

                                <span>{item.quantity} × {item.name}</span>

                                <span>{money(item.price * item.quantity)}</span>

                            </li>

                        ))}

                    </ul>

                    <div className="d-flex justify-content-between align-items-center">

                        <span className="fw-bold fs-5 text-warning">
                            {money(order.total)}
                        </span>

                        {order.can_cancel && (
                            <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => cancel(order)}
                            >
                                Cancel Order
                            </button>
                        )}

                    </div>

                </div>

            ))}

        </section>

    );

}


/* =========================
   Admin Dashboard
========================= */

function AdminOverview({ notify }) {

    const [stats, setStats] = useState(null);

    useEffect(() => {

        api("/api/admin/stats/")
            .then(setStats)
            .catch(err => notify(err.message, "danger"));

    }, []);

    if (!stats) {
        return <div className="loading"><div className="spinner-border text-warning"></div></div>;
    }

    const cards = [
        ["👥", stats.users, "Customers"],
        ["🚫", stats.suspended, "Suspended"],
        ["🍕", stats.foods, "Foods"],
        ["📦", stats.orders, "Orders"],
        ["⏳", stats.pending_orders, "Pending Orders"],
        ["💰", money(stats.revenue), "Revenue"]
    ];

    return (

        <div className="row g-4">

            {cards.map(card => (

                <div className="col-md-4 col-6" key={card[2]}>

                    <div className="stat-card shadow-sm">

                        <div className="fs-2">{card[0]}</div>

                        <div className="stat-number">{card[1]}</div>

                        <div className="text-muted">{card[2]}</div>

                    </div>

                </div>

            ))}

        </div>

    );

}


const EMPTY_FOOD = {
    name: "",
    cuisine: "",
    description: "",
    price: "",
    rating: "0",
    is_available: true
};


function AdminFoods({ notify, reloadFoods }) {

    const [foods, setFoods] = useState([]);

    const [editing, setEditing] = useState(null);  

    const [form, setForm] = useState(EMPTY_FOOD);

    const [file, setFile] = useState(null);

    const [errors, setErrors] = useState({});

    const [message, setMessage] = useState("");

    const [busy, setBusy] = useState(false);


    const load = async () => {

        try {

            const data = await api("/api/admin/foods/");

            setFoods(data.foods);

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    useEffect(() => {
        load();
    }, []);


    const openNew = () => {

        setForm(EMPTY_FOOD);
        setFile(null);
        setErrors({});
        setMessage("");
        setEditing(0);

    };


    const openEdit = (food) => {

        setForm({
            name: food.name,
            cuisine: food.cuisine,
            description: food.description,
            price: food.price,
            rating: food.rating,
            is_available: food.is_available
        });
        setFile(null);
        setErrors({});
        setMessage("");
        setEditing(food.id);

    };


    const update = (e) => {

        const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;

        setForm({ ...form, [e.target.name]: value });

        setErrors({ ...errors, [e.target.name]: "" });

    };


    const save = async (e) => {

        e.preventDefault();

        setBusy(true);

        setMessage("");

        const data = new FormData();

        Object.keys(form).forEach(key => data.append(key, form[key]));

        if (file) {
            data.append("image", file);
        }

        try {

            const url = editing === 0
                ? "/api/admin/foods/"
                : "/api/admin/foods/" + editing + "/";

            await api(url, { method: "POST", form: data });

            notify(editing === 0 ? "Food added." : "Food updated.", "success");

            setEditing(null);

            await load();

            reloadFoods();

        }

        catch (err) {

            setErrors(err.fields || {});

            setMessage(err.message);

        }

        finally {

            setBusy(false);

        }

    };


    const remove = async (food) => {

        if (!window.confirm("Delete " + food.name + "? This cannot be undone.")) {
            return;
        }

        try {

            await api("/api/admin/foods/" + food.id + "/", { method: "DELETE" });

            notify("Food deleted.", "success");

            await load();

            reloadFoods();

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    return (

        <>

            <div className="d-flex justify-content-between align-items-center mb-3">

                <h4 className="fw-bold mb-0">Foods</h4>

                <button className="btn btn-warning" onClick={openNew}>
                    + Add Food
                </button>

            </div>


            {editing !== null && (

                <div className="panel-card mb-4">

                    <h5 className="fw-bold mb-3">
                        {editing === 0 ? "Add Food" : "Edit Food"}
                    </h5>

                    {message && (
                        <div className="alert alert-danger">{message}</div>
                    )}

                    <form onSubmit={save} noValidate>

                        <div className="row">

                            <div className="col-md-6">
                                <Field label="Name" name="name" value={form.name} onChange={update} error={errors.name} />
                            </div>

                            <div className="col-md-6">
                                <Field label="Category (cuisine)" name="cuisine" value={form.cuisine} onChange={update} error={errors.cuisine} />
                            </div>

                            <div className="col-md-6">
                                <Field label="Price ($)" name="price" type="number" value={form.price} onChange={update} error={errors.price} />
                            </div>

                            <div className="col-md-6">
                                <Field label="Rating (0-5)" name="rating" type="number" value={form.rating} onChange={update} error={errors.rating} />
                            </div>

                        </div>

                        <div className="mb-3">

                            <label className="form-label fw-bold" htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                rows="3"
                                className={"form-control" + (errors.description ? " is-invalid" : "")}
                                value={form.description}
                                onChange={update}
                            />

                            {errors.description && (
                                <div className="invalid-feedback">{errors.description}</div>
                            )}

                        </div>

                        <div className="mb-3">

                            <label className="form-label fw-bold" htmlFor="image">
                                Image {editing !== 0 && "(leave empty to keep the current one)"}
                            </label>

                            <input
                                id="image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                className={"form-control" + (errors.image ? " is-invalid" : "")}
                                onChange={(e) => setFile(e.target.files[0] || null)}
                            />

                            {errors.image && (
                                <div className="invalid-feedback">{errors.image}</div>
                            )}

                            <div className="form-text">JPEG, PNG or WebP, up to 2 MB.</div>

                        </div>

                        <div className="form-check mb-3">

                            <input
                                id="is_available"
                                name="is_available"
                                type="checkbox"
                                className="form-check-input"
                                checked={form.is_available}
                                onChange={update}
                            />

                            <label className="form-check-label" htmlFor="is_available">
                                Available on the menu
                            </label>

                        </div>

                        <button type="submit" className="btn btn-warning me-2" disabled={busy}>
                            {busy ? "Saving..." : "Save"}
                        </button>

                        <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>
                            Cancel
                        </button>

                    </form>

                </div>

            )}


            <div className="panel-card table-responsive">

                <table className="table align-middle mb-0">

                    <thead>
                        <tr>
                            <th></th>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>

                    <tbody>

                        {foods.map(food => (

                            <tr key={food.id}>

                                <td><img src={food.image} className="admin-thumb" alt={food.name} /></td>

                                <td className="fw-bold">{food.name}</td>

                                <td>{food.cuisine}</td>

                                <td>{money(food.price)}</td>

                                <td>
                                    <span className={"badge text-bg-" + (food.is_available ? "success" : "secondary")}>
                                        {food.is_available ? "Available" : "Hidden"}
                                    </span>
                                </td>

                                <td className="text-end">

                                    <button className="btn btn-outline-secondary btn-sm me-2" onClick={() => openEdit(food)}>
                                        Edit
                                    </button>

                                    <button className="btn btn-outline-danger btn-sm" onClick={() => remove(food)}>
                                        Delete
                                    </button>

                                </td>

                            </tr>

                        ))}

                        {foods.length === 0 && (
                            <tr>
                                <td colSpan="6" className="text-center text-muted">
                                    No foods yet. Add your first meal.
                                </td>
                            </tr>
                        )}

                    </tbody>

                </table>

            </div>

        </>

    );

}


function AdminUsers({ notify }) {

    const [users, setUsers] = useState([]);

    const load = async () => {

        try {

            const data = await api("/api/admin/users/");

            setUsers(data.users);

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };

    useEffect(() => {
        load();
    }, []);


    const toggle = async (user) => {

        const action = user.is_active ? "suspend" : "activate";

        if (!window.confirm(action[0].toUpperCase() + action.slice(1) + " " + user.username + "?")) {
            return;
        }

        try {

            await api("/api/admin/users/" + user.id + "/" + action + "/", { method: "POST" });

            notify("User " + action + (action === "suspend" ? "ed." : "d."), "success");

            load();

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    return (

        <>

            <h4 className="fw-bold mb-3">Users</h4>

            <div className="panel-card table-responsive">

                <table className="table align-middle mb-0">

                    <thead>
                        <tr>
                            <th>Username</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Joined</th>
                            <th>Orders</th>
                            <th>Status</th>
                            <th></th>
                        </tr>
                    </thead>

                    <tbody>

                        {users.map(user => (

                            <tr key={user.id}>

                                <td className="fw-bold">{user.username}</td>

                                <td>{user.email}</td>

                                <td>{user.role}</td>

                                <td>{new Date(user.date_joined).toLocaleDateString()}</td>

                                <td>{user.orders}</td>

                                <td>
                                    <span className={"badge text-bg-" + (user.is_active ? "success" : "danger")}>
                                        {user.is_active ? "Active" : "Suspended"}
                                    </span>
                                </td>

                                <td className="text-end">

                                    {user.role !== "admin" && (

                                        <button
                                            className={"btn btn-sm " + (user.is_active ? "btn-outline-danger" : "btn-outline-success")}
                                            onClick={() => toggle(user)}
                                        >
                                            {user.is_active ? "Suspend" : "Activate"}
                                        </button>

                                    )}

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </>

    );

}


function AdminOrders({ notify }) {

    const [orders, setOrders] = useState([]);

    const load = async () => {

        try {

            const data = await api("/api/admin/orders/");

            setOrders(data.orders);

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };

    useEffect(() => {
        load();
    }, []);


    const changeStatus = async (order, status) => {

        try {

            await api("/api/admin/orders/" + order.id + "/status/", {
                method: "POST",
                body: { status }
            });

            notify("Order #" + order.id + " updated.", "success");

            load();

        }

        catch (err) {

            notify(err.message, "danger");

        }

    };


    return (

        <>

            <h4 className="fw-bold mb-3">Orders</h4>

            <div className="panel-card table-responsive">

                <table className="table align-middle mb-0">

                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Delivery</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Move to</th>
                        </tr>
                    </thead>

                    <tbody>

                        {orders.map(order => (

                            <tr key={order.id}>

                                <td>{order.id}</td>

                                <td>
                                    <div className="fw-bold">{order.username}</div>
                                    <div className="text-muted small">{formatDate(order.created_at)}</div>
                                </td>

                                <td>
                                    {order.items.map((item, index) => (
                                        <div key={index}>{item.quantity} × {item.name}</div>
                                    ))}
                                </td>

                                <td>
                                    <div>{order.address}</div>
                                    <div className="text-muted small">{order.phone}</div>
                                    {order.note && <div className="small">“{order.note}”</div>}
                                </td>

                                <td>{money(order.total)}</td>

                                <td><StatusBadge status={order.status} /></td>

                                <td>

                                    {order.next_statuses.length === 0 && (
                                        <span className="text-muted">Final</span>
                                    )}

                                    {order.next_statuses.map(status => (

                                        <button
                                            key={status}
                                            className={"btn btn-sm me-1 mb-1 btn-outline-" + (STATUS_COLORS[status] || "secondary")}
                                            onClick={() => changeStatus(order, status)}
                                        >
                                            {STATUS_LABELS[status]}
                                        </button>

                                    ))}

                                </td>

                            </tr>

                        ))}

                        {orders.length === 0 && (
                            <tr>
                                <td colSpan="7" className="text-center text-muted">
                                    No orders yet.
                                </td>
                            </tr>
                        )}

                    </tbody>

                </table>

            </div>

        </>

    );

}


function AdminDashboard({ notify, reloadFoods }) {

    const [tab, setTab] = useState("overview");

    const tabs = [
        ["overview", "Overview"],
        ["foods", "Foods"],
        ["users", "Users"],
        ["orders", "Orders"]
    ];

    return (

        <section className="container py-5">

            <div className="text-center mb-4">

                <h1 className="section-title">
                    Admin Dashboard 👑
                </h1>

                <p className="text-muted">
                    Manage the menu, customers and orders.
                </p>

            </div>


            <ul className="nav nav-tabs mb-4">

                {tabs.map(item => (

                    <li className="nav-item" key={item[0]}>

                        <button
                            className={"nav-link" + (tab === item[0] ? " active" : "")}
                            onClick={() => setTab(item[0])}
                        >
                            {item[1]}
                        </button>

                    </li>

                ))}

            </ul>


            {tab === "overview" && <AdminOverview notify={notify} />}

            {tab === "foods" && <AdminFoods notify={notify} reloadFoods={reloadFoods} />}

            {tab === "users" && <AdminUsers notify={notify} />}

            {tab === "orders" && <AdminOrders notify={notify} />}

        </section>

    );

}


/*
   Main App:
*/
const EMPTY_CART = { items: [], count: 0, total: "0.00" };


function App() {

    const [page, setPage] = useState("home");

    const [user, setUser] = useState(null);

    const [ready, setReady] = useState(false);

    const [foods, setFoods] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [cart, setCart] = useState(EMPTY_CART);

    const [toast, setToast] = useState(null);


    const isAdmin = Boolean(user && user.role === "admin");


    const notify = (text, type = "success") => {

        setToast({ text, type });

        setTimeout(() => setToast(null), 3000);

    };


    /* Fetch Food Data from Django API */

    const reloadFoods = async () => {

        try {

            const data = await api("/api/foods/");

            setFoods(data.foods);

            setError("");

        }

        catch (err) {

            setError("Could not load the menu. Please try again.");

        }

        finally {

            setLoading(false);

        }

    };


    const loadCart = async () => {

        try {

            const data = await api("/api/cart/");

            setCart(data.cart);

        }

        catch (err) {

            setCart(EMPTY_CART);

        }

    };


    useEffect(() => {

        const start = async () => {

            try {

                const data = await api("/api/auth/me/");

                setUser(data.user);

                if (data.user && data.user.role !== "admin") {
                    await loadCart();
                }

            }

            catch (err) {

                setUser(null);

            }

            setReady(true);

            reloadFoods();

        };

        start();

    }, []);


    const handleAuth = async (loggedInUser) => {

        setUser(loggedInUser);

        if (loggedInUser.role === "admin") {

            setPage("admin");

        }

        else {

            await loadCart();

            setPage("menu");

        }

        notify("Welcome, " + loggedInUser.username + "!");

    };


    const handleLogout = async () => {

        try {

            await api("/api/auth/logout/", { method: "POST" });

        }

        catch (err) {}

        setUser(null);

        setCart(EMPTY_CART);

        setPage("home");

        notify("You are logged out.");

        // Get a fresh CSRF token for the logged-out session.
        api("/api/auth/me/").catch(() => {});

    };


    const addToCart = async (food) => {

        if (!user) {

            notify("Please login to order food.", "warning");

            setPage("login");

            return;

        }

        try {

            const data = await api("/api/cart/", {
                method: "POST",
                body: { food_id: food.id, quantity: 1 }
            });

            setCart(data.cart);

            notify(food.name + " added to cart!");

        }

        catch (err) {

            if (err.status === 401) {

                setUser(null);

                setPage("login");

            }

            notify(err.message, "danger");

        }

    };


    const onOrderPlaced = async () => {

        await loadCart();

        setPage("orders");

        notify("Order placed! 🎉");

    };


    /* Pages that need a login or the admin role */

    let currentPage = page;

    if (["cart", "orders"].includes(page) && (!user || isAdmin)) {
        currentPage = user ? "admin" : "login";
    }

    if (page === "admin" && !isAdmin) {
        currentPage = user ? "home" : "login";
    }

    if (["login", "signup"].includes(page) && user) {
        currentPage = "home";
    }


    if (!ready) {

        return (
            <div className="loading">
                <div className="spinner-border text-warning" role="status"></div>
            </div>
        );

    }


    return (

        <>

            <Navbar
                setPage={setPage}
                user={user}
                cartCount={cart.count}
                onLogout={handleLogout}
            />


            {currentPage === "home" && (
                <Home setPage={setPage} />
            )}


            {currentPage === "menu" && (

                <Menu
                    foods={foods}
                    loading={loading}
                    error={error}
                    addToCart={addToCart}
                    isAdmin={isAdmin}
                />

            )}


            {(currentPage === "login" || currentPage === "signup") && (

                <AuthPage
                    key={currentPage}
                    mode={currentPage}
                    setPage={setPage}
                    onAuth={handleAuth}
                />

            )}


            {currentPage === "cart" && (

                <CartPage
                    cart={cart}
                    setCart={setCart}
                    setPage={setPage}
                    notify={notify}
                    onOrderPlaced={onOrderPlaced}
                />

            )}


            {currentPage === "orders" && (
                <OrdersPage notify={notify} />
            )}


            {currentPage === "admin" && (
                <AdminDashboard notify={notify} reloadFoods={reloadFoods} />
            )}


            <Toast toast={toast} />

        </>

    );

}


//Rendring: 

const root = ReactDOM.createRoot(
    document.getElementById("root")
);

root.render(<App />);
