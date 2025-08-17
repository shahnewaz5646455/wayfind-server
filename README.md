Travel Server
Welcome to the Travel Server, a robust backend for a travel booking and management platform. This server powers a web application that allows users to book tour packages, manage profiles, submit stories, apply as tour guides, and handle payments via Stripe. It is built with Node.js, Express, MongoDB, and integrates Firebase for authentication and Stripe for payments. The server is deployed on Vercel and accessible at https://travelserver-three.vercel.app/.
Table of Contents

Overview
Features
Tech Stack
Getting Started
Prerequisites
Installation
Environment Variables


API Endpoints
User Management
Booking Management
Tour Guide Management
Package Management
Story Management
Payment Processing
Admin Operations


Deployment
Contributing
License
Contact

Overview
The Travel Server is designed to support a travel booking platform where users can:

Create and manage user profiles.
Book tour packages and view their bookings.
Apply to become tour guides and manage guide applications.
Share travel stories and manage story content.
Process payments securely via Stripe.
Allow admins to oversee packages, tour guides, and analytics.

The server is deployed on Vercel at https://travelserver-three.vercel.app/ and uses MongoDB for data storage, Firebase for authentication, and Stripe for payment processing.
Features

User Management: Register, update, and retrieve user profiles with role-based access (user, tour guide, admin).
Booking System: Create, cancel, accept, or reject bookings for tour packages.
Tour Guide Management: Apply as a tour guide, approve/reject applications, and fetch guide details.
Package Management: Add and retrieve tour packages, including random package suggestions.
Story Management: Create, update, delete, and fetch travel stories, including random story selection.
Payment Integration: Secure payment processing using Stripe for booking payments.
Admin Dashboard: Overview analytics (total payments, guides, packages, clients, stories) and user management.
Authentication: Firebase-based token verification for secure API access.
Responsive API: RESTful endpoints with proper error handling and validation.

Tech Stack

Backend: Node.js, Express
Database: MongoDB (MongoDB Atlas)
Authentication: Firebase Authentication
Payment Processing: Stripe
Environment Management: dotenv
Deployment: Vercel
Other Dependencies: cors, mongodb, firebase-admin

Getting Started
Prerequisites

Node.js: Version 14.x or higher
MongoDB Atlas: A MongoDB Atlas account for database hosting
Firebase: A Firebase project with a service account key
Stripe: A Stripe account with API keys for payment processing
Vercel CLI: For deployment (optional for local development)
Git: For version control

Installation

Clone the Repository:
git clone https://github.com/shahnewaz5646455/travel-server.git
cd travel-server


Install Dependencies:
npm install


Set Up Environment Variables:Create a .env file in the project root and add the following:
PORT=3000
DB_USER=your_mongodb_username
DB_PASS=your_mongodb_password
FB_SERVICE_KEY=your_base64_encoded_firebase_service_account_key
STRIPE_SECRET_KEY=your_stripe_secret_key


Replace your_mongodb_username and your_mongodb_password with your MongoDB Atlas credentials.
Replace your_base64_encoded_firebase_service_account_key with your Firebase service account key (base64 encoded).
Replace your_stripe_secret_key with your Stripe secret key.


Run the Server Locally:
npm start

The server will start on http://localhost:3000.


Environment Variables



Variable
Description



PORT
Port for the server (default: 3000)


DB_USER
MongoDB Atlas username


DB_PASS
MongoDB Atlas password


FB_SERVICE_KEY
Base64-encoded Firebase service account key


STRIPE_SECRET_KEY
Stripe secret key for payment processing


Note: Never commit .env or firebaseKey.json to version control. Ensure they are listed in .gitignore.
API Endpoints
Below is a summary of the key API endpoints provided by the server. All endpoints are prefixed with https://travelserver-three.vercel.app/.
User Management

POST /user: Create a new user.
Body: { email, displayName, role, ... }


GET /user/:email: Retrieve user details by email (requires Firebase token).
PUT /user/:email: Update user details (requires Firebase token).
PATCH /users/:id: Update specific user fields by ID.
GET /users: Retrieve all users (admin only, requires Firebase token).
GET /users/search?q=:query: Search users by display name or email (requires Firebase token).
GET /user-role/:email: Get user role by email.
PUT /users/role/tour-guide/:email: Update user role to tour guide.

Booking Management

POST /booking: Create a new booking.
Body: { packageId, touristEmail, tourDate, price, ... }


GET /my-bookings/:email/:username: Retrieve bookings by user email and name (requires Firebase token).
DELETE /booking/:id: Cancel a booking by ID.
PUT /bookings/accept/:id: Accept a booking (requires Firebase token).
PUT /bookings/reject/:id: Reject a booking (requires Firebase token).
PUT /bookings/:bookingId: Update booking details.
GET /bookings/guide/:id: Retrieve bookings for a specific guide (requires Firebase token).

Tour Guide Management

POST /tour-guides: Submit a tour guide application (requires Firebase token).
GET /tour-guide/:id: Retrieve tour guide details by ID.
GET /tour-guides/email/:email: Retrieve tour guide by email (requires Firebase token).
GET /all-tour-guides: Retrieve all approved tour guides.
GET /random-tour-guides: Retrieve 6 random tour guides.
GET /tour-guides/pending: Retrieve pending tour guide applications (admin only, requires Firebase token).
PUT /tour-guides/approve/:id: Approve a tour guide application.
DELETE /tour-guides/:id: Delete a tour guide by ID.

Package Management

POST /packages: Add a new tour package (admin only, requires Firebase token).
GET /package/:id: Retrieve a tour package by ID.
GET /all-packages: Retrieve all tour packages.
GET /random-packages: Retrieve 3 random tour packages.

Story Management

POST /stories: Create a new travel story (requires Firebase token).
GET /stories: Retrieve all stories.
GET /stories/random: Retrieve 4 random stories.
GET /stories/:authorEmail: Retrieve stories by author email (requires Firebase token).
PUT /stories/:id: Update a story by ID.
DELETE /stories/:id: Delete a story by ID.
PATCH /stories/:id/remove-image: Remove an image from a story.

Payment Processing

POST /create-checkout-session: Create a Stripe payment intent.
Body: { price, email, bookingId }


POST /payments: Record a payment in the database.
Body: { price, email, bookingId, ... }



Admin Operations

GET /admin-overview: Retrieve analytics for total payments, guides, packages, clients, and stories (admin only, requires Firebase token).
GET /users/role/:role: Retrieve users by role (e.g., user, tour-guide, admin).

Deployment
The server is deployed on Vercel at https://travelserver-three.vercel.app/. To deploy your own instance:

Install Vercel CLI:npm install -g vercel


Deploy to Vercel:vercel


Set Environment Variables in Vercel:
Go to your Vercel project dashboard.
Navigate to Settings > Environment Variables.
Add DB_USER, DB_PASS, FB_SERVICE_KEY, and STRIPE_SECRET_KEY.



Contributing
Contributions are welcome! To contribute:

Fork the repository.
Create a new branch (git checkout -b feature/your-feature).
Make your changes and commit (git commit -m "Add your feature").
Push to your branch (git push origin feature/your-feature).
Create a Pull Request on GitHub.

Please ensure your code follows the project's coding standards and includes appropriate tests.
License
This project is licensed under the MIT License. See the LICENSE file for details.
Contact
For questions or support, contact the repository owner at GitHub or open an issue in the repository.

Happy traveling with the Travel Server! 🌍✨