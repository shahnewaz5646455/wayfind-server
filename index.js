const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const e = require("express");
const admin = require("firebase-admin");

dotenv.config();

const decodedKey = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf8"
);

console.log(decodedKey);
const serviceAccount = JSON.parse(decodedKey);
// const serviceAccount = require("./firebaseKey.json");
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);
const app = express();
const port = process.env.PORT || 3000;



app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.xcqa2pl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// ...existing code...

async function run() {
  try {
    // await client.connect();
    const pakageCollection = client.db("pakageDB").collection("pakage");
    const paymenthistory = client.db("paymentDB").collection("payments");
    const tourGuide = client.db("tourDB").collection("guide");
    const booking = client.db("bookingDB").collection("booking");
    const user = client.db("userDB").collection("user");
    const stories = client.db("storyDB").collection("story");
    // verify token
    const verifyFBToken = async (req, res, next) => {
      const authHeader = req.headers.authorization;
      console.log(authHeader, "verification");
      if (!authHeader) {
        return res.status(401).send({ message: "unauthorized access" });
      }
      const token = authHeader.split(" ")[1];
      if (!token) {
        return res.status(401).send({ message: "unauthorized access" });
      }

      // verify the token
      try {
        const decoded = await admin.auth().verifyIdToken(token);
        req.decoded = decoded;
        console.log(decoded);
        next();
      } catch (error) {
        return res.status(403).send({ message: "forbidden access" });
      }
    };
    // verifyAdmin
    const verifyAdmin = async (req, res, next) => {
      const email = req.decoded.email; // Get email from the decoded token set by verifyFBToken
      console.log(email, "admin");
      if (!email) {
        return res
          .status(403)
          .send({ message: "forbidden access: Email not found in token" });
      }

      try {
        const query = { email: email };
        const foundUser = await user.findOne(query);

        if (!foundUser || foundUser.role !== "admin") {
          return res
            .status(403)
            .send({ message: "forbidden access: Not an admin" });
        }
        next(); // User is an admin, proceed
      } catch (error) {
        console.error("Error verifying admin role:", error);
        res
          .status(500)
          .send({ message: "Internal server error during admin verification" });
      }
    };
    app.get("/users/role/:role", async (req, res) => {
      try {
        const role = req.params.role;

        // Find all users matching the specified role
        const users = await client
          .db("userDB")
          .collection("user")
          .find({ role })
          .toArray();

        res.status(200).json(users);
      } catch (error) {
        console.error("Error fetching users by role:", error);
        res
          .status(500)
          .json({ message: "Server error while fetching users by role." });
      }
    });

    app.delete("/booking/:id", async (req, res) => {
      const id = req.params.id;

      try {
        const result = await booking.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Booking not found." });
        }

        res.status(200).json({ message: "Booking deleted successfully." });
      } catch (error) {
        console.error("Delete booking error:", error);
        res.status(500).json({ message: "Internal server error." });
      }
    });

    app.put("/user/:email", verifyFBToken, async (req, res) => {
      try {
        const email = req.params.email;
        const updatedUser = req.body;

        if (!email) {
          return res.status(400).json({ error: "Email parameter is required" });
        }

        const query = { email: email };
        const updateDoc = {
          $set: updatedUser,
        };

        const result = await user.updateOne(query, updateDoc, {
          upsert: false,
        });

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json({ message: "User updated successfully", result });
      } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    app.get("/stories/random", async (req, res) => {
      try {
        const storiesCollection = client.db("storyDB").collection("story");

        const randomStories = await storiesCollection
          .aggregate([{ $sample: { size: 4 } }])
          .toArray();

        res.status(200).json(randomStories);
      } catch (error) {
        console.error("Error fetching random stories:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    app.get("/stories", async (req, res) => {
      try {
        const storiesCollection = client.db("storyDB").collection("story");
        const stories = await storiesCollection.find().toArray();
        res.status(200).json(stories);
      } catch (error) {
        console.error("Failed to fetch stories:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    app.get("/tour-guides/email/:email", verifyFBToken, async (req, res) => {
      try {
        const { email } = req.params;

        if (!email) {
          return res.status(400).json({ error: "Email is required" });
        }

        const guide = await tourGuide.findOne({ contact: email });

        if (!guide) {
          return res.status(404).json({ message: "Tour guide not found" });
        }

        res.json(guide);
      } catch (error) {
        console.error("Error fetching tour guide by email:", error);
        res.status(500).json({ error: "Failed to fetch tour guide" });
      }
    });

    app.put("/bookings/accept/:id", verifyFBToken, async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid booking ID" });
        }

        const result = await booking.updateOne(
          { _id: new ObjectId(id) },
          { $set: { status: "accepted" } }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Booking not found" });
        }

        res.json({
          message: "Booking accepted successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error accepting booking:", error);
        res.status(500).json({ error: "Failed to accept booking" });
      }
    });

    app.put("/bookings/reject/:id", verifyFBToken, async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid booking ID" });
        }

        const result = await booking.updateOne(
          { _id: new ObjectId(id) },
          { $set: { status: "rejected" } }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Booking not found" });
        }

        res.json({
          message: "Booking rejected successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error rejecting booking:", error);
        res.status(500).json({ error: "Failed to reject booking" });
      }
    });

    app.get("/bookings/guide/:id", verifyFBToken, async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid guide ID" });
        }

        const guideBookings = await booking.find({ guideId: id }).toArray();

        if (!guideBookings.length) {
          return res
            .status(404)
            .json({ message: "No bookings found for this guide." });
        }

        res.json(guideBookings);
      } catch (error) {
        console.error("Error fetching bookings by guide ID:", error);
        res.status(500).json({ error: "Failed to fetch bookings" });
      }
    });

    app.get("/admin/overview", verifyFBToken, verifyAdmin, async (req, res) => {
      try {
        // 1. Total Payment (sum of `price`)
        const payments = await paymenthistory.find({}).toArray();
        const totalPayment = payments.reduce(
          (sum, item) => sum + (item.price || 0),
          0
        );

        // 2. Total Tour Guides
        const totalTourGuides = await tourGuide.estimatedDocumentCount();

        // 3. Total Packages
        const totalPackages = await pakageCollection.estimatedDocumentCount();

        // 4. Total Clients (role: "user")
        const totalClients = await user.countDocuments({ role: "user" });

        // 5. Total Stories
        const totalStories = await stories.estimatedDocumentCount();

        res.json({
          totalPayment,
          totalTourGuides,
          totalPackages,
          totalClients,
          totalStories,
        });
      } catch (error) {
        console.error("Error fetching admin overview:", error);
        res.status(500).json({ error: "Failed to fetch overview data" });
      }
    });

    app.get("/user/:email", verifyFBToken, async (req, res) => {
      try {
        const { email } = req.params;
        const foundUser = await user.findOne({ email: email });
        if (!foundUser) {
          return res.status(404).json({ message: "User not found" });
        }
        res.json(foundUser);
      } catch (error) {
        console.error("Error fetching user by email:", error);
        res.status(500).json({ error: "Failed to fetch user" });
      }
    });
    app.get("/users/search", verifyFBToken, async (req, res) => {
      try {
        const { q } = req.query;
        if (!q) {
          return res.status(400).json({ error: "Search query is required" });
        }
        const searchRegex = new RegExp(q, "i");
        const users = await user
          .find({
            $or: [
              { displayName: { $regex: searchRegex } },
              { userEmail: { $regex: searchRegex } },
            ],
          })
          .toArray();
        res.json(users);
      } catch (error) {
        console.error("Error searching users:", error);
        res.status(500).json({ error: "Failed to search users" });
      }
    });
    app.get("/users", verifyFBToken, verifyAdmin, async (req, res) => {
      try {
        const users = await user.find({}).toArray();
        res.json(users);
      } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).json({ error: "Failed to fetch users" });
      }
    });

    app.post("/packages", verifyFBToken, verifyAdmin, async (req, res) => {
      try {
        const packageData = req.body;
        if (!packageData || Object.keys(packageData).length === 0) {
          return res.status(400).json({ error: "No package data provided" });
        }
        const result = await pakageCollection.insertOne(packageData);
        res.status(201).json({
          message: "Package added successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error adding package:", error);
        res.status(500).json({ error: "Failed to add package" });
      }
    });

    app.put("/users/role/tour-guide/:email", async (req, res) => {
      try {
        const { email } = req.params;

        if (!email) {
          return res.status(400).json({ error: "Email parameter is required" });
        }

        const result = await user.updateOne(
          { email: email },
          { $set: { role: "tour-guide" } }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.json({
          message: "User role updated to tour-guide successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating user role:", error);
        res.status(500).json({ error: "Failed to update user role" });
      }
    });

    app.get(
      "/tour-guides/pending",
      verifyFBToken,
      verifyAdmin,
      async (req, res) => {
        try {
          const pendingGuides = await tourGuide
            .find({ status: "pending" })
            .toArray();

          if (pendingGuides.length === 0) {
            return res
              .status(404)
              .json({ message: "No pending tour guides found." });
          }

          res.json(pendingGuides);
        } catch (error) {
          console.error("Error fetching pending tour guides:", error);
          res.status(500).json({ error: "Failed to fetch pending guides" });
        }
      }
    );

    app.delete("/tour-guides/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid guide ID" });
        }

        const result = await tourGuide.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Tour guide not found" });
        }

        res.json({ message: "Tour guide deleted successfully" });
      } catch (error) {
        console.error("Error deleting tour guide:", error);
        res.status(500).json({ error: "Failed to delete tour guide" });
      }
    });

    app.put("/tour-guides/approve/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid guide ID" });
        }

        const result = await tourGuide.updateOne(
          { _id: new ObjectId(id), status: "pending" },
          { $set: { status: "approved" } }
        );

        if (result.matchedCount === 0) {
          return res
            .status(404)
            .json({ message: "Pending tour guide not found" });
        }

        res.json({
          message: "Tour guide approved successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error approving tour guide:", error);
        res.status(500).json({ error: "Failed to approve tour guide" });
      }
    });

    app.get("/tour-guides/approved", async (req, res) => {
      try {
        const approvedGuides = await tourGuide
          .find({ status: "approved" })
          .toArray();

        if (approvedGuides.length === 0) {
          return res
            .status(404)
            .json({ message: "No approved tour guides found." });
        }

        res.json(approvedGuides);
      } catch (error) {
        console.error("Error fetching approved tour guides:", error);
        res.status(500).json({ error: "Failed to fetch approved guides" });
      }
    });

    app.get("/user-role/:email", async (req, res) => {
      try {
        const { email } = req.params;
        const userData = await user.findOne({ email: email });

        if (!userData) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({ role: userData.role });
      } catch (error) {
        console.error("Error fetching user role:", error);
        res.status(500).json({ error: "Failed to fetch user role" });
      }
    });
    app.put("/bookings/:bookingId", async (req, res) => {
      const { bookingId } = req.params;
      const updateData = req.body;

      try {
        const result = await booking.updateOne(
          {
            packageId: bookingId,
          }, // Filter by bookingId
          { $set: updateData } // Update fields
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ message: "Booking not found" });
        }

        res.json({ message: "Booking updated successfully", result });
      } catch (error) {
        console.error("Error updating booking:", error);
        res.status(500).json({ error: "Internal Server Error" });
      }
    });

    app.post("/create-checkout-session", async (req, res) => {
      try {
        const { price, email, bookingId } = req.body;
        if (!price || !email || !bookingId) {
          return res.status(400).json({ error: "Missing required fields" });
        }
        const paymentIntent = await stripe.paymentIntents.create({
          amount: price,
          currency: "usd",
          payment_method_types: ["card"],
          metadata: { bookingId, email },
        });
        res.json({ clientSecret: paymentIntent.client_secret });
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Server error" });
      }
    });
    // ...existing code...

    app.post("/payments", async (req, res) => {
      try {
        const paymentData = req.body;
        if (!paymentData || Object.keys(paymentData).length === 0) {
          return res.status(400).json({ error: "No payment data provided" });
        }
        const result = await paymenthistory.insertOne(paymentData);
        res.status(201).json({
          message: "Payment added successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error adding payment:", error);
        res.status(500).json({ error: "Failed to add payment" });
      }
    });

    // ...existing code...

    // PATCH endpoint to update user information
    app.patch("/users/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const updates = req.body;

        // Validate the ID
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid user ID" });
        }

        // Validate updates object
        if (!updates || Object.keys(updates).length === 0) {
          return res.status(400).json({ error: "No update data provided" });
        }

        // Prevent updating email if provided (you might want this to be immutable)
        if (updates.email) {
          return res.status(400).json({ error: "Email cannot be changed" });
        }

        // Add updatedAt timestamp
        updates.updatedAt = new Date();

        const result = await user.updateOne(
          { _id: new ObjectId(id) },
          { $set: updates }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.json({
          message: "User updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ error: "Failed to update user" });
      }
    });

    // POST endpoint to add a new tour guide
    app.post("/tour-guides", verifyFBToken, async (req, res) => {
      try {
        const guideData = req.body;
        console.log(guideData);
        const query = {
          contact: guideData.contact,
        };
        const existingGuide = await tourGuide.findOne(query);
        if (existingGuide) {
          return res
            .status(400)
            .json({ message: "You have already applied as a tour guide." });
        }
        const result = await tourGuide.insertOne(guideData);
        res.status(201).json({
          message: "Tour guide application submitted successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error submitting tour guide application:", error);
        res.status(500).json({ error: "Failed to submit application" });
      }
    });

    // PATCH endpoint to update a story
    app.put("/stories/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const updatedData = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid story ID" });
        }

        // Remove the _id field from updatedData to prevent updating it
        delete updatedData._id;

        // Add updatedAt timestamp
        updatedData.updatedAt = new Date();

        const result = await stories.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "Story not found" });
        }

        res.json({
          message: "Story updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating story:", error);
        res.status(500).json({ error: "Failed to update story" });
      }
    });

    app.get("/stories/:authorEmail", verifyFBToken, async (req, res) => {
      try {
        const { authorEmail } = req.params;
        const decodedEmail = req.decoded.email;

        // Check if the email from the token matches the requested email
        if (decodedEmail !== authorEmail) {
          return res.status(403).json({ message: "Forbidden access" });
        }

        const query = { authorEmail: authorEmail };
        const userStories = await stories.find(query).toArray();

        if (userStories.length === 0) {
          return res
            .status(404)
            .json({ message: "No stories found for this email." });
        }

        res.json(userStories);
      } catch (error) {
        console.error("Error fetching stories by email:", error);
        res.status(500).json({ error: "Failed to fetch stories." });
      }
    });

    // In index.js, inside the run() function
    app.delete("/stories/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const result = await stories.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).json({ message: "Story not found." });
        }
        res.status(200).json({ message: "Story deleted successfully." });
      } catch (error) {
        console.error("Error deleting story:", error);
        res.status(500).json({ error: "Failed to delete story." });
      }
    });
    app.get(
      "/my-bookings/:email/:username",
      verifyFBToken,
      async (req, res) => {
        try {
          const { email, username } = req.params;
          const query = { touristEmail: email, touristName: username };
          const bookings = await booking.find(query).toArray();

          if (bookings.length === 0) {
            return res
              .status(404)
              .json({ message: "No bookings found for this user." });
          }

          res.json(bookings);
        } catch (error) {
          console.error(
            "Error fetching bookings by email and username:",
            error
          );
          res.status(500).json({ error: "Failed to fetch bookings." });
        }
      }
    );

    app.post("/stories", verifyFBToken, async (req, res) => {
      try {
        const storyData = req.body;
        console.log(storyData);
        const result = await stories.insertOne(storyData);
        res.status(201).json({
          message: "Story added successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error adding story:", error);
        res.status(500).json({ error: "Failed to add story" });
      }
    });

    app.patch("/stories/:id/remove-image", async (req, res) => {
      try {
        const { id } = req.params;
        const { imageUrl } = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid story ID" });
        }

        if (!imageUrl) {
          return res.status(400).json({ error: "No image URL provided" });
        }

        const result = await stories.updateOne(
          { _id: new ObjectId(id) },
          { $pull: { images: imageUrl } }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "Story not found" });
        }

        res.json({
          message: "Image removed successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error removing image from story:", error);
        res.status(500).json({ error: "Failed to remove image" });
      }
    });

    app.post("/user", async (req, res) => {
      try {
        const userData = req.body;
        const query = { email: userData.email };
        const existingUser = await user.findOne(query);

        if (existingUser) {
          return res.status(400).json({ message: "The user already exists" });
        }

        const result = await user.insertOne(userData);
        res.status(201).json({
          message: "User created successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({ error: "Failed to create user" });
      }
    });

    app.get("/tour-guide/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const query = { _id: new ObjectId(id) };
        const guide = await tourGuide.findOne(query);

        if (!guide) {
          return res.status(404).json({ error: "Tour guide not found" });
        }

        res.json(guide);
      } catch (error) {
        console.error("Error fetching tour guide:", error);
        res.status(500).json({ error: "Failed to fetch tour guide" });
      }
    });

    app.post("/booking", async (req, res) => {
      try {
        const bookingData = req.body;

        // You can adjust the query fields as per your uniqueness logic
        const query = {
          packageId: bookingData.packageId,
          touristEmail: bookingData.touristEmail,
        };

        const existingBooking = await booking.findOne(query);

        if (existingBooking) {
          return res
            .status(400)
            .json({ message: "This booking is already added" });
        }

        const result = await booking.insertOne(bookingData);
        res.status(201).json({
          message: "Booking created successfully",
          insertedId: result.insertedId,
        });
      } catch (error) {
        console.error("Error creating booking:", error);
        res.status(500).json({ error: "Failed to create booking" });
      }
    });

    // In your existing MongoDB connection setup (where you have other routes)
    app.get("/package/:id", async (req, res) => {
      try {
        const { id } = req.params; // Extract ID from URL parameter
        const query = { _id: new ObjectId(id) };
        const package = await pakageCollection.findOne(query);

        if (!package) {
          return res.status(404).json({ error: "Package not found" });
        }

        res.json(package);
      } catch (error) {
        console.error("Error fetching package:", error);
        res.status(500).json({ error: "Failed to fetch package" });
      }
    });
    app.get("/all-tour-guides", async (req, res) => {
      try {
        const allGuides = await tourGuide
          .find({ status: "approved" })
          .toArray();
        res.json(allGuides);
      } catch (error) {
        console.error("Error fetching approved tour guides:", error);
        res.status(500).json({ error: "Failed to fetch tour guides" });
      }
    });

    app.get("/all-packages", async (req, res) => {
      try {
        const allPackages = await pakageCollection.find({}).toArray();
        res.json(allPackages);
      } catch (error) {
        console.error("Error fetching all packages:", error);
        res.status(500).json({ error: "Failed to fetch packages" });
      }
    });
    app.get("/random-tour-guides", async (req, res) => {
      try {
        const randomGuides = await tourGuide
          .aggregate([{ $sample: { size: 6 } }])
          .toArray();
        res.json(randomGuides);
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Failed to fetch random tour guides" });
      }
    });

    app.get("/random-packages", async (req, res) => {
      try {
        const randomPackages = await pakageCollection
          .aggregate([{ $sample: { size: 3 } }])
          .toArray();
        res.json(randomPackages);
      } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Failed to fetch random packages" });
      }
    });

    // Send a ping to confirm a successful connection
    // await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } catch (err) {
    console.error(err);
  }
  // Do NOT close the client here!
}
run().catch(console.dir);

// ...existing code...

app.get("/", (req, res) => {
  res.send("This server is working ");
});

app.listen(port, () => {
  console.log(`Server running on port ${port}! The battle begins!`);
});