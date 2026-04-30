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

// ================= AUTH MIDDLEWARE =================

// Check if logged in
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

// ================= HOME PAGES =================

app.get("/", (req, res) => {
  res.render("home");
});

app.get("/about", (req, res) => {
  res.render("about");
});

app.get("/services", (req, res) => {
  res.render("services");
});

app.get("/contact", (req, res) => {
  res.render("contact");
});

// ================= AUTH ROUTES (BASIC PLACEHOLDERS) =================

app.get("/login", (req, res) => {
  res.render("login", {title: "Login"});
});


app.get("/register", (req, res) => {
    res.render("register");
});

app.get("/dashboard", (req, res) => {
    res.render("dashboard");
});

app.get("/products", (req, res) => {
    res.render("products");
});

app.get("/product-in", (req, res) => {
    res.render("product-in");
});

app.get("/product-out", (req, res) => {
    res.render("product-out");
});

app.get("/orders", (req, res) => {
    res.render("orders");
});

app.get("/users", (req, res) => {
    res.render("users");
});

// logout
app.get("/logout", (req, res) => {
   req.session.destroy((err) => {
      if (err) {
         return res.send("Logout failed");
      }
      res.redirect("/login");
   });
});

app.post("/register", async(req, res) => {
   const {name, email, password} = req.body;
   
   try{
      //hash pass
      const hashedPassword =  await bcrypt.hash(password,10);

      
   const sql = "INSERT INTO users (name, email, password) VALUES (?,?,?)";

   db.query(sql, [name, email, hashedPassword], (err, result) =>{
        if(err){
          console.log("Insert error:",err);
          return res.send("Registration failed");
        } else {
          console.log("User registered successfully");
          res.redirect("/login");
        }

   });

   } catch(err){
     console.log("Hashing error:", err);
     res.send("Error in Processing a Request");
   }
});

app.post("/login", (req, res) => {
   const { email, password } = req.body;

   const sql = "SELECT * FROM users WHERE email = ?";

   db.query(sql, [email], async (err, result) => {
      if (err) {
         console.log("Query error:", err);
         return res.send("Login failed");
      }

      if (result.length === 0) {
         return res.send("User not found");
      }

      const user = result[0];

      try {
         const match = await bcrypt.compare(password, user.password);

         if (match) {
            console.log("Login successful");
            res.redirect("/dashboard");
         } else {
            res.send("Incorrect password");
         }

      } catch (err) {
         console.log("Compare error:", err);
         res.send("Login error");
      }
   });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});