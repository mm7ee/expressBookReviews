const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const BASE_URL = "http://localhost:5000";

// Data endpoint that serves the raw book records. The routes below read from it with Axios.
public_users.get('/booksdb', (req, res) => {
  return res.status(200).json(books);
});

// Fetch every book asynchronously with Axios
const fetchBooks = async () => {
  const response = await axios.get(`${BASE_URL}/booksdb`);
  return response.data;
};

// Return the books whose field ("author" or "title") matches value, ignoring case
const findBooksBy = async (field, value) => {
  const allBooks = await fetchBooks();
  return Object.entries(allBooks)
    .filter(([, book]) => book[field].toLowerCase() === value.toLowerCase())
    .map(([isbn, book]) => ({ isbn, ...book }));
};

// Register a new user
public_users.post("/register", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password are required" });
  }
  if (!isValid(username)) {
    return res.status(409).json({ message: "Username is invalid or already exists" });
  }

  users.push({ username, password });
  return res.status(201).json({ message: "Customer successfully registered. Now you can log in" });
});

// Get the book list available in the shop (async/await with Axios)
public_users.get('/', async (req, res) => {
  try {
    const allBooks = await fetchBooks();
    return res.status(200).json(allBooks);
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving books", error: error.message });
  }
});

// Get book details based on ISBN (async/await with Axios)
public_users.get('/isbn/:isbn', async (req, res) => {
  const { isbn } = req.params;
  try {
    const allBooks = await fetchBooks();
    if (!Object.hasOwn(allBooks, isbn)) {
      return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
    }
    return res.status(200).json(allBooks[isbn]);
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving book by ISBN", error: error.message });
  }
});

// Get book details based on author (async/await with Axios)
public_users.get('/author/:author', async (req, res) => {
  const { author } = req.params;
  try {
    const matches = await findBooksBy("author", author);
    if (matches.length === 0) {
      return res.status(404).json({ message: `No books found by author ${author}` });
    }
    return res.status(200).json({ booksbyauthor: matches });
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving books by author", error: error.message });
  }
});

// Get all books based on title (async/await with Axios)
public_users.get('/title/:title', async (req, res) => {
  const { title } = req.params;
  try {
    const matches = await findBooksBy("title", title);
    if (matches.length === 0) {
      return res.status(404).json({ message: `No books found with title ${title}` });
    }
    return res.status(200).json({ booksbytitle: matches });
  } catch (error) {
    return res.status(500).json({ message: "Error retrieving books by title", error: error.message });
  }
});

// Get book reviews based on ISBN
public_users.get('/review/:isbn', (req, res) => {
  const { isbn } = req.params;
  if (!Object.hasOwn(books, isbn)) {
    return res.status(404).json({ message: `No book found with ISBN ${isbn}` });
  }
  return res.status(200).json(books[isbn].reviews);
});

module.exports.general = public_users;
