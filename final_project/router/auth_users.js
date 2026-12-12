const express = require('express');
const jwt = require('jsonwebtoken');
let books = require('./booksdb.js');
const regd_users = express.Router();

// Registered users: [{ username, password }]
let users = [];

// A username is valid if it is non-empty and not already taken
const isValid = (username) => {
  return typeof username === 'string' && username.trim() !== '' &&
    !users.some((user) => user.username === username);
};

// Check that username and password match a registered user
const authenticatedUser = (username, password) => {
  return users.some((user) => user.username === username && user.password === password);
};

// Login as a registered user
regd_users.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: 'Invalid login. Check username and password' });
  }

  const accessToken = jwt.sign({ data: password }, 'access', { expiresIn: 60 * 60 });
  req.session.authorization = { accessToken, username };

  return res.status(200).json({ message: 'Customer successfully logged in' });
});

// Add or modify a book review (review text is sent as a query parameter or in the body)
regd_users.put('/auth/review/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  const review = req.query.review || (req.body && req.body.review);
  const username = req.session.authorization.username;

  if (!books[isbn]) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  if (!review) {
    return res.status(400).json({ message: 'A review is required' });
  }

  // One review per user per book: the user's name is the key
  const alreadyReviewed = books[isbn].reviews[username] !== undefined;
  books[isbn].reviews[username] = review;

  return res.status(200).json({
    message: `Review for the book with ISBN ${isbn} ${alreadyReviewed ? 'modified' : 'added'} successfully`,
    reviews: books[isbn].reviews,
  });
});

// Delete the logged-in user's review for a book
regd_users.delete('/auth/review/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  const username = req.session.authorization.username;

  if (!books[isbn]) {
    return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
  }
  if (books[isbn].reviews[username] === undefined) {
    return res.status(404).json({ message: 'You have no review for this book' });
  }

  delete books[isbn].reviews[username];

  return res.status(200).json({
    message: `Review for the ISBN ${isbn} posted by the user ${username} deleted`,
  });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
