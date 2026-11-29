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



// **** Login & Signup - Phase 3 *****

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


    /* Quick checks in the browser. The server checks everything again. */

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