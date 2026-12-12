const express = require('express');
const axios = require('axios');
let books = require('./booksdb.js');
let isValid = require('./auth_users.js').isValid;
let users = require('./auth_users.js').users;
const public_users = express.Router();

const BASE_URL = 'http://localhost:5000';

/* ------------------------------------------------------------------ *
 * Direct routes (read the books database)
 * ------------------------------------------------------------------ */

// Register a new user
public_users.post('/register', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  if (!isValid(username)) {
    return res.status(409).json({ message: 'User already exists!' });
  }

  users.push({ username, password });
  return res.status(200).json({ message: 'User successfully registered. Now you can login' });
});

// Get the list of all books
public_users.get('/', (req, res) => {
  return res.status(200).json(books);
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${req.params.isbn} not found` });
  }
  return res.status(200).json(book);
});

// Get books based on author
public_users.get('/author/:author', (req, res) => {
  const author = req.params.author.toLowerCase();
  const booksbyauthor = Object.keys(books)
    .filter((isbn) => books[isbn].author.toLowerCase() === author)
    .map((isbn) => ({ isbn, title: books[isbn].title, reviews: books[isbn].reviews }));

  if (booksbyauthor.length === 0) {
    return res.status(404).json({ message: `No books found for author ${req.params.author}` });
  }
  return res.status(200).json({ booksbyauthor });
});

// Get books based on title
public_users.get('/title/:title', (req, res) => {
  const title = req.params.title.toLowerCase();
  const booksbytitle = Object.keys(books)
    .filter((isbn) => books[isbn].title.toLowerCase() === title)
    .map((isbn) => ({ isbn, author: books[isbn].author, reviews: books[isbn].reviews }));

  if (booksbytitle.length === 0) {
    return res.status(404).json({ message: `No books found with title ${req.params.title}` });
  }
  return res.status(200).json({ booksbytitle });
});

// Get book reviews
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) {
    return res.status(404).json({ message: `Book with ISBN ${req.params.isbn} not found` });
  }
  return res.status(200).json(book.reviews);
});

/* ------------------------------------------------------------------ *
 * Axios versions: retrieve books with Promise callbacks and async/await
 * ------------------------------------------------------------------ */

// Task: get all books (Promise callbacks)
const getAllBooks = () => {
  return axios.get(`${BASE_URL}/`).then((response) => response.data);
};

// Task: get book by ISBN (Promise callbacks)
const getBookByISBN = (isbn) => {
  return axios
    .get(`${BASE_URL}/isbn/${encodeURIComponent(isbn)}`)
    .then((response) => response.data);
};

// Task: get books by author (async/await)
const getBooksByAuthor = async (author) => {
  const response = await axios.get(`${BASE_URL}/author/${encodeURIComponent(author)}`);
  return response.data;
};

// Task: get books by title (async/await)
const getBooksByTitle = async (title) => {
  const response = await axios.get(`${BASE_URL}/title/${encodeURIComponent(title)}`);
  return response.data;
};

// Send an Axios error back to the caller
const handleAxiosError = (res, error) => {
  const status = error.response ? error.response.status : 500;
  const message = error.response ? error.response.data : { message: error.message };
  return res.status(status).json(message);
};

public_users.get('/axios/books', (req, res) => {
  getAllBooks()
    .then((data) => res.status(200).json(data))
    .catch((error) => handleAxiosError(res, error));
});

public_users.get('/axios/isbn/:isbn', (req, res) => {
  getBookByISBN(req.params.isbn)
    .then((data) => res.status(200).json(data))
    .catch((error) => handleAxiosError(res, error));
});

public_users.get('/axios/author/:author', async (req, res) => {
  try {
    const data = await getBooksByAuthor(req.params.author);
    return res.status(200).json(data);
  } catch (error) {
    return handleAxiosError(res, error);
  }
});

public_users.get('/axios/title/:title', async (req, res) => {
  try {
    const data = await getBooksByTitle(req.params.title);
    return res.status(200).json(data);
  } catch (error) {
    return handleAxiosError(res, error);
  }
});

module.exports.general = public_users;
