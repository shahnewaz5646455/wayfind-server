
    app.get("/stories/:authorEmail", verifyFBToken, async (req, res) => {
      try {
        const { authorEmail } = req.params;
        console.log(authorEmail);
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