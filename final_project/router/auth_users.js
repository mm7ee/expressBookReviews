const express = require('express');
const jwt = require('jsonwebtoken');
let books = require("./booksdb.js");
const regd_users = express.Router();

const JWT_SECRET = "access";

let users = [];

// A username is valid if it is a non-empty string that nobody has registered yet
const isValid = (username) => {
  return typeof username === "string"
    && username.trim() !== ""
    && !users.some((user) => user.username === username);
};

// Check that the username and password match a registered user
const authenticatedUser = (username, password) => {
  return users.some((user) => user.username === username && user.password === password);
};

// Only registered users can log in
regd_users.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  const accessToken = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
  req.session.authorization = { accessToken, username };
  return res.status(200).json({ message: "Customer successfully logged in" });
});

// Add a book review, or modify the user's existing one
regd_users.put("/auth/review/:isbn", (req, res) => {
  const { isbn } = req.params;
  const review = req.query.review || req.body.review;
  const { username } = req.user;

  if (!Object.hasOwn(books, isbn)) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  if (!review) {
    return res.status(400).json({ message: "Review text is required" });
  }

  const action = Object.hasOwn(books[isbn].reviews, username) ? "updated" : "added";
  books[isbn].reviews[username] = review;
  return res.status(200).json({
    message: `The review for the book with ISBN ${isbn} has been ${action}`,
    reviews: books[isbn].reviews
  });
});

// Delete the logged-in user's own review
regd_users.delete("/auth/review/:isbn", (req, res) => {
  const { isbn } = req.params;
  const { username } = req.user;

  if (!Object.hasOwn(books, isbn)) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  if (!Object.hasOwn(books[isbn].reviews, username)) {
    return res.status(404).json({ message: `${username} has no review for ISBN ${isbn}` });
  }

  delete books[isbn].reviews[username];
  return res.status(200).json({
    message: `The review for the book with ISBN ${isbn} posted by ${username} has been deleted`
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
module.exports.JWT_SECRET = JWT_SECRET;
