const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const db = require("./public/db");
const bcrypt = require("bcrypt");

const app = express();

// ================= MIDDLEWARE =================
app.set("view engine", "ejs");
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
  secret: "bakery_secret_key",
  resave: false,
  saveUninitialized: true
}));

// ================= AUTH =================
function isAuthenticated(req, res, next) {
  if (req.session.user) {
    next();
  } else {
    res.redirect("/login");
  }
}

// Only manager access
function isManager(req, res, next) {
  if (req.session.user && req.session.user.role === "manager") {
    next();
  } else {
    res.send("Access Denied: Manager Only");
  }
}
// ================= HOME =================
app.get("/", (req, res) => res.render("home"));
app.get("/about", (req, res) => res.render("about"));
app.get("/services", (req, res) => res.render("services"));
app.get("/contact", (req, res) => res.render("contact"));

// ================= AUTH PAGES =================
app.get("/login", (req, res) => res.render("login"));
app.get("/register", (req, res) => res.render("register"));
app.get("/dashboard", isAuthenticated, (req, res) => res.render("dashboard"));

app.get("/products", isAuthenticated, (req, res) => res.render("products"));
app.get("/product-in", isAuthenticated, (req, res) => res.render("product-in"));
app.get("/product-out", isAuthenticated, (req, res) => res.render("product-out"));
app.get("/orders", isAuthenticated, (req, res) => res.render("orders"));

// ================= USERS =================
app.get("/users", (req, res) => {

   const sql = "SELECT * FROM users ORDER BY id DESC";

   db.query(sql, (err, results) => {

      if (err) {
         console.log("DB ERROR:", err);
         return res.send("Error fetching users");
      }

      return res.render("users", { users: results || [] });

   });

});

// ================= DELETE USER =================
app.get("/users/delete/:id", (req, res) => {

   const id = req.params.id;

   const sql = "DELETE FROM users WHERE id = ?";

   db.query(sql, [id], (err) => {

      if (err) {
         console.log("Delete error:", err);
         return res.send("Error deleting user");
      }

      res.redirect("/users");

   });

});

// ================= EDIT USER PAGE (FIXED ROUTE) =================
app.get("/edit-user/:id", (req, res) => {

   const id = req.params.id;

   const sql = "SELECT * FROM users WHERE id = ?";

   db.query(sql, [id], (err, result) => {

      if (err) {
         console.log(err);
         return res.send("Error fetching user");
      }

      res.render("edit-user", {
         user: result[0]
      });

   });

});

// ================= UPDATE USER =================
app.post("/update-user/:id", (req, res) => {

   const id = req.params.id;

   const { name, email, role } = req.body;

   const sql = `
      UPDATE users
      SET name=?, email=?, role=?
      WHERE id=?
   `;

   db.query(sql, [name, email, role, id], (err) => {

      if (err) {
         console.log(err);
         return res.send("Update failed");
      }

      res.redirect("/users");

   });

});

//Form for adding Product
app.get("/products/add-product", isAuthenticated, (req, res) => {

   res.render("add-product");

});
//Insert Products
app.post("/products/add", isAuthenticated, (req, res) => {
   const { name, price, category, quantity } = req.body;

   if (!name || !price || !category || !quantity) {
      return res.send("All fields are required");
   }

   if (isNaN(price) || isNaN(quantity)) {
      return res.send("Price and quantity must be numbers");
   }

   const sql = "INSERT INTO products (name, price, category, quantity) VALUES (?,?,?,?)";

   db.query(sql, [name, price, category, quantity], (err) => {
      if (err) {
         console.log("Insert product error:", err);
         return res.send("Failed to add product");
      }

      res.redirect("/products");
   });
});

// ================= REGISTER =================
app.post("/register", async (req, res) => {

   const { name, email, password } = req.body;

   const hashedPassword = await bcrypt.hash(password, 10);

   const sql = "INSERT INTO users (name, email, password, role) VALUES (?,?,?, 'client')";

   db.query(sql, [name, email, hashedPassword], (err) => {

      if (err) {
         console.log(err);
         return res.send("Registration failed");
      }

      res.redirect("/login");

   });
});

// ================= LOGIN =================
app.post("/login", (req, res) => {

   const { email, password } = req.body;

   const sql = "SELECT * FROM users WHERE email = ?";

   db.query(sql, [email], async (err, result) => {

      if (err) return res.send("Login error");

      if (result.length === 0) return res.send("User not found");

      const user = result[0];

      const match = await bcrypt.compare(password, user.password);

      if (match) {
         req.session.user = user;
         res.redirect("/dashboard");
      } else {
         res.send("Wrong password");
      }

   });
});

// ================= LOGOUT =================
app.get("/logout", (req, res) => {
   req.session.destroy(() => {
      res.redirect("/login");
   });
});

// ================= SERVER =================
app.listen(3000, () => {
   console.log("Server running on http://localhost:3000");
});