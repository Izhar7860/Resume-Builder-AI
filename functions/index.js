const functions = require("firebase-functions");
const admin = require("firebase-admin");
const cors = require("cors")({origin: true});

// Initialize Firebase Admin
admin.initializeApp();

const db = admin.firestore();

// ==========================================
// ATS SCORING FUNCTION
// ==========================================
exports.scoreResume = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    if (req.method !== "POST") {
      return res.status(405).json({error: "Method not allowed"});
    }

    try {
      const {resume, jobDescription} = req.body;

      if (!resume || !jobDescription) {
        return res.status(400).json({error: "Resume and job description required"});
      }

      const score = calculateATSScore(resume, jobDescription);
      const keywords = extractKeywords(jobDescription);
      const missing = findMissingKeywords(resume, keywords);

      res.json({
        score,
        keywords,
        missing,
        suggestions: generateSuggestions(missing, resume)
      });
    } catch (error) {
      console.error("Error scoring resume:", error);
      res.status(500).json({error: error.message});
    }
  });
});

// ==========================================
// SAVE RESUME FUNCTION
// ==========================================
exports.saveResume = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    if (req.method !== "POST") {
      return res.status(405).json({error: "Method not allowed"});
    }

    try {
      const {userId, resumeData, title} = req.body;

      if (!userId || !resumeData) {
        return res.status(400).json({error: "User ID and resume data required"});
      }

      const resumeRef = db.collection("users").doc(userId)
        .collection("resumes").doc();

      await resumeRef.set({
        title: title || "Untitled Resume",
        data: resumeData,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });

      res.json({
        success: true,
        resumeId: resumeRef.id
      });
    } catch (error) {
      console.error("Error saving resume:", error);
      res.status(500).json({error: error.message});
    }
  });
});

// ==========================================
// GET RESUME FUNCTION
// ==========================================
exports.getResume = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    if (req.method !== "GET") {
      return res.status(405).json({error: "Method not allowed"});
    }

    try {
      const {userId, resumeId} = req.query;

      if (!userId || !resumeId) {
        return res.status(400).json({error: "User ID and resume ID required"});
      }

      const resumeDoc = await db.collection("users").doc(userId)
        .collection("resumes").doc(resumeId).get();

      if (!resumeDoc.exists) {
        return res.status(404).json({error: "Resume not found"});
      }

      res.json({
        id: resumeDoc.id,
        ...resumeDoc.data()
      });
    } catch (error) {
      console.error("Error fetching resume:", error);
      res.status(500).json({error: error.message});
    }
  });
});

// ==========================================
// LIST RESUMES FUNCTION
// ==========================================
exports.listResumes = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    if (req.method !== "GET") {
      return res.status(405).json({error: "Method not allowed"});
    }

    try {
      const {userId} = req.query;

      if (!userId) {
        return res.status(400).json({error: "User ID required"});
      }

      const snapshot = await db.collection("users").doc(userId)
        .collection("resumes").orderBy("updatedAt", "desc").get();

      const resumes = [];
      snapshot.forEach(doc => {
        resumes.push({
          id: doc.id,
          ...doc.data()
        });
      });

      res.json({resumes});
    } catch (error) {
      console.error("Error listing resumes:", error);
      res.status(500).json({error: error.message});
    }
  });
});

// ==========================================
// DELETE RESUME FUNCTION
// ==========================================
exports.deleteResume = functions.https.onRequest((req, res) => {
  cors(req, res, async () => {
    if (req.method !== "DELETE") {
      return res.status(405).json({error: "Method not allowed"});
    }

    try {
      const {userId, resumeId} = req.body;

      if (!userId || !resumeId) {
        return res.status(400).json({error: "User ID and resume ID required"});
      }

      await db.collection("users").doc(userId)
        .collection("resumes").doc(resumeId).delete();

      res.json({success: true});
    } catch (error) {
      console.error("Error deleting resume:", error);
      res.status(500).json({error: error.message});
    }
  });
});

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function calculateATSScore(resume, jobDescription) {
  const resumeText = resume.toLowerCase();
  const jobText = jobDescription.toLowerCase();

  const jobKeywords = jobText.match(/\b\w+\b/g) || [];
  const keywords = [...new Set(jobKeywords)];

  let matches = 0;
  keywords.forEach(keyword => {
    if (resumeText.includes(keyword)) {
      matches++;
    }
  });

  return Math.round((matches / keywords.length) * 100);
}

function extractKeywords(jobDescription) {
  const common = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
    "have", "has", "do", "does", "did", "will", "would", "could", "should",
    "may", "might", "must", "can", "this", "that", "these", "those"
  ]);

  const words = jobDescription
    .toLowerCase()
    .match(/\b\w+\b/g) || [];

  return [...new Set(words)]
    .filter(word => word.length > 3 && !common.has(word))
    .slice(0, 20);
}

function findMissingKeywords(resume, keywords) {
  const resumeText = resume.toLowerCase();
  return keywords.filter(keyword => !resumeText.includes(keyword));
}

function generateSuggestions(missingKeywords, resume) {
  const suggestions = [];

  missingKeywords.slice(0, 5).forEach(keyword => {
    suggestions.push(`Consider adding "${keyword}" to your resume`);
  });

  if (resume.length < 500) {
    suggestions.push("Your resume might be too short. Consider adding more details");
  }

  if (!resume.toLowerCase().includes("achievement") &&
      !resume.toLowerCase().includes("accomplishment")) {
    suggestions.push("Add achievement and accomplishment statements");
  }

  if (!resume.toLowerCase().includes("quantifiable") &&
      !resume.toLowerCase().includes("percent") &&
      !resume.toLowerCase().includes("%")) {
    suggestions.push("Use metrics and numbers to quantify your achievements");
  }

  return suggestions;
}

// ==========================================
// TRIGGER: Update user stats on resume creation
// ==========================================
exports.updateUserStatsOnResume = functions.firestore
  .document("users/{userId}/resumes/{resumeId}")
  .onCreate(async (snap, context) => {
    const {userId} = context.params;

    try {
      const userRef = db.collection("users").doc(userId);
      await userRef.update({
        resumeCount: admin.firestore.FieldValue.increment(1),
        lastModified: admin.firestore.FieldValue.serverTimestamp()
      });
    } catch (error) {
      console.error("Error updating user stats:", error);
    }
  });

// ==========================================
// TRIGGER: Clean up on user deletion
// ==========================================
exports.cleanupOnUserDelete = functions.auth.user().onDelete(async (user) => {
  try {
    await db.collection("users").doc(user.uid).delete();
  } catch (error) {
    console.error("Error cleaning up user data:", error);
  }
});
