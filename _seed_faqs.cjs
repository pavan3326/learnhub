const { Client } = require("pg");

async function main() {
  const client = new Client({
    host: "34.46.225.176",
    port: 5432,
    user: "postgres",
    password: "Sheldon@01",
    database: "click_analytics",
  });
  await client.connect();
  console.log("Connected to database");

  const sql = `
    SET search_path TO learnhub;

    INSERT INTO cms_faqs (question, answer, status, published_at, created_at, updated_at)
    VALUES
      ('How do I enroll in a course or learning path?',
       'Navigate to the Catalog from the sidebar, find a course or learning path you''re interested in, and click the "Enroll" or "Subscribe" button. You''ll have immediate access to start learning.',
       'published', NOW(), NOW(), NOW()),
      ('Can I download course materials for offline use?',
       'Yes. Most units include downloadable resources such as PDFs and reference guides. Look for the download icon within each unit''s Resources section.',
       'published', NOW(), NOW(), NOW()),
      ('How do I earn a certificate?',
       'Complete all required modules and units in a course, then pass the final assessment with the minimum passing score. Your certificate will appear in the Certificates section of your dashboard.',
       'published', NOW(), NOW(), NOW()),
      ('What browsers are supported?',
       'LearnHub works best on the latest versions of Google Chrome, Mozilla Firefox, Microsoft Edge, and Apple Safari. We recommend keeping your browser updated for the best experience.',
       'published', NOW(), NOW(), NOW()),
      ('How do I track my learning progress?',
       'Your Dashboard shows all enrolled courses with progress bars, completion stats, streaks, and badges. You can also view detailed analytics in the My Learning section.',
       'published', NOW(), NOW(), NOW()),
      ('Can I retake an assessment?',
       'Yes, most assessments allow multiple attempts. The number of allowed attempts is shown on the assessment page before you begin. Your best score is recorded.',
       'published', NOW(), NOW(), NOW()),
      ('How do I change my learning preferences?',
       'Click the "Edit Learning Preferences" button on your Dashboard to re-open the onboarding questionnaire. You can update your role, goals, learning style, and weekly time commitment at any time.',
       'published', NOW(), NOW(), NOW()),
      ('Who do I contact for technical support?',
       'Use the Help section in the learner portal for FAQs and guides. For further assistance, reach out to your organization''s LMS administrator or email support@learnhub.com.',
       'published', NOW(), NOW(), NOW())
    ON CONFLICT DO NOTHING;
  `;

  try {
    const result = await client.query(sql);
    console.log("FAQ seed executed successfully");
    
    // Verify
    const check = await client.query("SELECT COUNT(*) as count FROM learnhub.cms_faqs WHERE status = 'published'");
    console.log(`Published FAQs in database: ${check.rows[0].count}`);
  } catch (err) {
    console.error("Seed error:", err.message);
  } finally {
    await client.end();
    console.log("Disconnected");
  }
}

main();
