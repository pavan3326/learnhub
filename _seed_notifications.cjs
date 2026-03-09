/**
 * Seed realistic notifications across all consoles:
 *   - Learners: enrollment, completion, achievement, deadline, reminder, announcement
 *   - Admins (also have CMS + instructor access): announcement, reminder, achievement, deadline
 */
const { Client } = require("pg");

const client = new Client({
  host: "34.46.225.176",
  port: 5432,
  database: "click_analytics",
  user: "postgres",
  password: "Sheldon@01",
});

// ── Actual User IDs from the live database ──
const USERS = {
  // Admins (have admin, CMS, instructor console access)
  pavan_kallur:       "a71a6f47-9b7e-43d2-be43-d2806e18dd5c",
  abhimanyu_gautam:   "843663cb-2dd1-437a-9cc6-fb1be022b9d0",
  neha_rathore:       "52d4007c-266e-4931-ae69-520e6f72cce5",
  rahul_anand:        "82a3b288-ad3d-4bac-a7ab-9e2dc7575e40",
  // Learners
  harichandana_k:     "16913a9a-6072-458f-97f6-bfae07863768",
  madan_t:            "23ffe407-9581-447e-801f-e6908cee3414",
  manikanta_r:        "ced64248-4b98-4b12-8c26-2d2af4a6151e",
  pratha_gautam:      "59fcdeee-b5c3-4f0f-9bf0-4952fecd829d",
  sachin_y:           "d9f62772-13b7-4ef4-84ae-9d867143ab87",
  vaibhav_p:          "fdf3f7a9-a399-4ac8-8239-eaf03a00c3ec",
};

// Helper: minutes ago
function ago(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

// ── Notification seed data ──
const notifications = [
  // ═══════════════════════════════════════════
  // LEARNER NOTIFICATIONS (visible in learner portal bell + /notifications)
  // ═══════════════════════════════════════════

  // -- harichandana_k --
  { userId: USERS.harichandana_k, type: "enrollment",   title: "Enrolled: Mutual Fund Fundamentals",         message: "You have been enrolled in 'Mutual Fund Fundamentals'. Start learning now to build your MF expertise!",                        link: "/my-learning",                    metadata: { productName: "Mutual Fund Fundamentals" },            createdAt: ago(5) },
  { userId: USERS.harichandana_k, type: "completion",    title: "Course Completed! 🎉",                       message: "Congratulations! You completed 'AML & KYC Compliance Basics' with a score of 92%. Great work!",                               link: "/achievements",                   metadata: { productName: "AML & KYC Compliance Basics", score: 92 }, createdAt: ago(45) },
  { userId: USERS.harichandana_k, type: "achievement",   title: "Badge Earned: Compliance Champion",           message: "You've earned the 'Compliance Champion' badge for completing the AML & KYC Compliance track!",                                link: "/achievements",                   metadata: { badgeName: "Compliance Champion" },                   createdAt: ago(44) },
  { userId: USERS.harichandana_k, type: "deadline",      title: "Deadline Approaching: Risk Management 101",   message: "Your enrollment in 'Risk Management 101' expires in 3 days. Complete the remaining 2 modules to finish on time.",              link: "/my-learning",                    metadata: { productName: "Risk Management 101", daysLeft: 3 },     createdAt: ago(120) },
  { userId: USERS.harichandana_k, type: "reminder",      title: "Continue where you left off",                 message: "You're 65% through 'Derivatives Trading Essentials'. Pick up from Module 4: Options Pricing to keep your streak going!",       link: "/my-learning",                    metadata: { productName: "Derivatives Trading Essentials", progress: 65 }, createdAt: ago(180) },
  { userId: USERS.harichandana_k, type: "announcement",  title: "New Course Available: ESG Investing",         message: "A new course 'ESG & Sustainable Investing' is now available in the catalog. Explore the latest trends in responsible finance!",  link: "/catalog",                        metadata: {},                                                     createdAt: ago(300) },

  // -- madan_t --
  { userId: USERS.madan_t, type: "enrollment",     title: "Enrolled: Digital Marketing for Finance",     message: "You have been enrolled in 'Digital Marketing for Finance'. This course covers social media strategy for BFSI.",                 link: "/my-learning",                    metadata: { productName: "Digital Marketing for Finance" },        createdAt: ago(10) },
  { userId: USERS.madan_t, type: "achievement",    title: "Certificate Earned: Content Marketing Pro",   message: "You've earned the 'Content Marketing Professional' certification! Download your certificate from the achievements page.",       link: "/certificates",                   metadata: { certName: "Content Marketing Professional" },         createdAt: ago(60) },
  { userId: USERS.madan_t, type: "reminder",       title: "Assessment due tomorrow",                     message: "Your 'Brand Strategy Assessment' is due tomorrow at 5:00 PM IST. Make sure to complete it before the deadline.",                link: "/my-learning",                    metadata: { assessmentName: "Brand Strategy Assessment" },        createdAt: ago(240) },
  { userId: USERS.madan_t, type: "announcement",   title: "New Course Available: ESG Investing",         message: "A new course 'ESG & Sustainable Investing' is now available in the catalog. Explore the latest trends in responsible finance!",  link: "/catalog",                        metadata: {},                                                     createdAt: ago(300) },
  { userId: USERS.madan_t, type: "completion",     title: "Module Completed! ✅",                         message: "You completed Module 2: Client Discovery in 'Wealth Advisory Fundamentals'. Keep going — 3 modules remaining!",                 link: "/my-learning",                    metadata: { moduleName: "Client Discovery", remaining: 3 },       createdAt: ago(90) },

  // -- manikanta_r --
  { userId: USERS.manikanta_r, type: "enrollment",   title: "Enrolled: Advanced Sales Techniques",         message: "You have been enrolled in 'Advanced Sales Techniques for Wealth Management'. Start building your advisory skills!",             link: "/my-learning",                    metadata: { productName: "Advanced Sales Techniques" },            createdAt: ago(15) },
  { userId: USERS.manikanta_r, type: "deadline",     title: "Compliance Training Due in 5 Days",           message: "Your mandatory 'Annual SEBI Compliance Training' must be completed by March 14. Failure to complete may impact your license.",  link: "/my-learning",                    metadata: { productName: "Annual SEBI Compliance Training", daysLeft: 5 }, createdAt: ago(200) },
  { userId: USERS.manikanta_r, type: "announcement", title: "New Course Available: ESG Investing",         message: "A new course 'ESG & Sustainable Investing' is now available in the catalog. Explore the latest trends in responsible finance!",  link: "/catalog",                        metadata: {},                                                     createdAt: ago(300) },
  { userId: USERS.manikanta_r, type: "achievement",  title: "Badge Earned: Fast Learner 🏅",               message: "You've earned the 'Fast Learner' badge for completing 3 courses in one week!",                                                  link: "/achievements",                   metadata: { badgeName: "Fast Learner" },                          createdAt: ago(100) },

  // -- pratha_gautam --
  { userId: USERS.pratha_gautam, type: "enrollment",   title: "Enrolled: Cloud Security for FinTech",       message: "You have been enrolled in 'Cloud Security for FinTech'. Learn AWS & GCP security patterns for financial applications.",          link: "/my-learning",                    metadata: { productName: "Cloud Security for FinTech" },           createdAt: ago(8) },
  { userId: USERS.pratha_gautam, type: "completion",   title: "Path Completed! 🎓",                         message: "Congratulations! You've completed the entire 'DevSecOps Foundations' learning path. All 4 courses and the final assessment!",    link: "/achievements",                   metadata: { pathName: "DevSecOps Foundations" },                   createdAt: ago(100) },
  { userId: USERS.pratha_gautam, type: "achievement",  title: "Certificate Earned: DevSecOps Professional", message: "You've earned the 'DevSecOps Professional' certification! Your credential is ready for download.",                             link: "/certificates",                   metadata: { certName: "DevSecOps Professional" },                 createdAt: ago(99) },
  { userId: USERS.pratha_gautam, type: "announcement", title: "New Course Available: ESG Investing",        message: "A new course 'ESG & Sustainable Investing' is now available in the catalog. Explore the latest trends in responsible finance!",  link: "/catalog",                        metadata: {},                                                     createdAt: ago(300) },

  // -- sachin_y --
  { userId: USERS.sachin_y, type: "enrollment",   title: "Enrolled: Financial Modeling with Excel",      message: "You have been enrolled in 'Financial Modeling with Excel & Python'. Master valuation, DCF, and scenario analysis.",               link: "/my-learning",                    metadata: { productName: "Financial Modeling with Excel" },        createdAt: ago(12) },
  { userId: USERS.sachin_y, type: "reminder",     title: "Resume your learning streak 🔥",               message: "You haven't logged in for 3 days. Your learning streak is at risk! Complete a module today to keep it going.",                   link: "/learn/dashboard",                metadata: { streakDays: 7 },                                      createdAt: ago(360) },
  { userId: USERS.sachin_y, type: "completion",   title: "Assessment Passed! 🎯",                        message: "You scored 88% on the 'Process Optimization Quiz'. You've met the passing criteria. Well done!",                               link: "/achievements",                   metadata: { assessmentName: "Process Optimization Quiz", score: 88 }, createdAt: ago(150) },
  { userId: USERS.sachin_y, type: "announcement", title: "New Course Available: ESG Investing",          message: "A new course 'ESG & Sustainable Investing' is now available in the catalog. Explore the latest trends in responsible finance!",  link: "/catalog",                        metadata: {},                                                     createdAt: ago(300) },

  // -- vaibhav_p --
  { userId: USERS.vaibhav_p, type: "enrollment",   title: "Enrolled: Operations Excellence in Banking",   message: "You have been enrolled in 'Operations Excellence in Banking'. Learn lean methodology and process optimization for banks.",        link: "/my-learning",                    metadata: { productName: "Operations Excellence in Banking" },     createdAt: ago(25) },
  { userId: USERS.vaibhav_p, type: "deadline",     title: "Certification Expiring: CRM Specialist",       message: "Your 'CRM Specialist' certification expires on March 20. Complete the renewal course to maintain your credential.",              link: "/my-learning",                    metadata: { certName: "CRM Specialist", expiryDate: "2026-03-20" }, createdAt: ago(600) },
  { userId: USERS.vaibhav_p, type: "announcement", title: "Platform Maintenance: March 12",               message: "Scheduled maintenance on March 12, 2026, 2:00-4:00 AM IST. The platform will be briefly unavailable.",                        link: null,                              metadata: {},                                                     createdAt: ago(1440) },
  { userId: USERS.vaibhav_p, type: "reminder",     title: "Continue where you left off",                  message: "You're 40% through 'Customer Success Fundamentals'. Resume Module 3: Retention Strategies to stay on track.",                   link: "/my-learning",                    metadata: { productName: "Customer Success Fundamentals", progress: 40 }, createdAt: ago(480) },

  // ═══════════════════════════════════════════
  // ADMIN / INSTRUCTOR / CMS NOTIFICATIONS
  // (Admins have access to all consoles — these appear in their bell icon)
  // ═══════════════════════════════════════════

  // -- pavan_kallur (primary admin) --
  { userId: USERS.pavan_kallur, type: "announcement",  title: "System Update: Notification Engine Live",     message: "The new end-to-end notification system is now active. In-app notifications, email queue, and admin broadcast are fully operational.", link: "/admin/notifications",         metadata: {},                                                     createdAt: ago(2) },
  { userId: USERS.pavan_kallur, type: "achievement",   title: "Platform Milestone: 500 Enrollments! 🎉",    message: "The platform has crossed 500 total enrollments across all products. Learner engagement is growing steadily.",                      link: "/admin/reports",               metadata: { totalEnrollments: 500 },                              createdAt: ago(60) },
  { userId: USERS.pavan_kallur, type: "reminder",      title: "Monthly Compliance Report Due",               message: "The March 2026 compliance training completion report is due to the regulatory team by March 15. Generate it from the reports page.", link: "/admin/reports",             metadata: {},                                                     createdAt: ago(300) },
  { userId: USERS.pavan_kallur, type: "announcement",  title: "New Users Onboarded: Batch 7",               message: "30 new users from 'Onboarding Batch 7' have been provisioned. All accounts are active and assigned to their respective cohorts.",   link: "/admin/users",                metadata: { newUserCount: 30 },                                   createdAt: ago(400) },
  { userId: USERS.pavan_kallur, type: "deadline",      title: "License Renewal: SEBI Compliance Module",    message: "The SEBI Compliance content license expires on March 31. Contact the vendor to renew before expiry to avoid content lockout.",      link: "/admin/integrations",         metadata: { expiryDate: "2026-03-31" },                           createdAt: ago(1000) },
  { userId: USERS.pavan_kallur, type: "reminder",      title: "Audit Log Review: Weekly",                   message: "Weekly audit log review is due. 127 events logged this week including 3 role changes and 5 bulk imports.",                        link: "/admin/audit",                metadata: { eventCount: 127 },                                    createdAt: ago(1200) },
  // CMS-relevant notifications for pavan (shown when in CMS console)
  { userId: USERS.pavan_kallur, type: "announcement",  title: "Content Published: ESG & Sustainable Investing", message: "The course 'ESG & Sustainable Investing' has been published and is now live in the catalog. 8 modules, 3 assessments.",          link: "/cms/products",               metadata: { productName: "ESG & Sustainable Investing" },         createdAt: ago(290) },
  { userId: USERS.pavan_kallur, type: "reminder",      title: "Content Review: 3 Drafts Pending Approval",  message: "3 content drafts are awaiting your review in the CMS workflow queue. Oldest draft is 4 days old.",                               link: "/cms/workflow",               metadata: { pendingCount: 3 },                                    createdAt: ago(350) },
  // Instructor-relevant notifications for pavan
  { userId: USERS.pavan_kallur, type: "completion",    title: "Learner Milestone: Harichandana",            message: "Harichandana completed 'AML & KYC Compliance Basics' with a 92% score and earned the Compliance Champion badge.",                link: "/instructor/progress",        metadata: { learnerName: "Harichandana", score: 92 },             createdAt: ago(44) },
  { userId: USERS.pavan_kallur, type: "reminder",      title: "5 Assessments Awaiting Grading",             message: "You have 5 ungraded assessment submissions. Oldest submission is 2 days old. Review them in the grading dashboard.",              link: "/instructor/grading",         metadata: { pendingCount: 5 },                                    createdAt: ago(120) },

  // -- abhimanyu_gautam --
  { userId: USERS.abhimanyu_gautam, type: "announcement", title: "System Update: Notification Engine Live",  message: "The new end-to-end notification system is now active. In-app notifications, email queue, and admin broadcast are fully operational.", link: "/admin/notifications",      metadata: {},                                                     createdAt: ago(2) },
  { userId: USERS.abhimanyu_gautam, type: "achievement",  title: "HR Training Compliance: 95% Complete",     message: "95% of employees have completed their mandatory HR compliance training. Only 7 learners remaining. Follow up to reach 100%.",      link: "/admin/reports",               metadata: { completionRate: 95 },                                 createdAt: ago(100) },
  { userId: USERS.abhimanyu_gautam, type: "reminder",     title: "Quarterly Access Review Due",              message: "Quarterly user access review is due by March 15. Review role assignments and console access for all active users.",                 link: "/admin/console-access",       metadata: {},                                                     createdAt: ago(500) },
  { userId: USERS.abhimanyu_gautam, type: "announcement", title: "New Course Published: ESG Investing",     message: "The CMS team has published 'ESG & Sustainable Investing'. It's now available in the catalog for enrollment assignments.",          link: "/admin/courses",              metadata: { courseName: "ESG & Sustainable Investing" },          createdAt: ago(600) },
  { userId: USERS.abhimanyu_gautam, type: "deadline",     title: "Budget Submission: Training Q2 2026",     message: "Q2 2026 training budget must be submitted by March 20. Review cost projections from the reports dashboard.",                      link: "/admin/reports",              metadata: {},                                                     createdAt: ago(800) },
  // CMS notifications for abhimanyu
  { userId: USERS.abhimanyu_gautam, type: "reminder",     title: "2 Units Need Media Re-upload",            message: "2 units have broken media references after the recent storage migration. Re-upload the assets from the CMS media library.",         link: "/cms/media",                  metadata: { brokenCount: 2 },                                     createdAt: ago(200) },

  // -- neha_rathore --
  { userId: USERS.neha_rathore, type: "announcement",  title: "System Update: Notification Engine Live",     message: "The new end-to-end notification system is now active. In-app notifications, email queue, and admin broadcast are fully operational.", link: "/admin/notifications",         metadata: {},                                                     createdAt: ago(2) },
  { userId: USERS.neha_rathore, type: "completion",    title: "Cohort Progress: Winter Compliance 80%",      message: "The 'Winter Compliance 2026' cohort has reached 80% overall completion. 6 learners still have modules remaining.",                 link: "/instructor/progress",        metadata: { cohortName: "Winter Compliance 2026", completion: 80 }, createdAt: ago(90) },
  { userId: USERS.neha_rathore, type: "reminder",      title: "3 Assessments Awaiting Grading",              message: "You have 3 ungraded submissions for 'KYC Procedures Assessment'. Please review them at your earliest convenience.",                link: "/instructor/grading",         metadata: { pendingCount: 3 },                                    createdAt: ago(240) },
  { userId: USERS.neha_rathore, type: "announcement",  title: "Content Version: Risk Mgmt 101 Updated",     message: "Version 2.1 of 'Risk Management 101' has been published with updated regulatory references and 2 new practice scenarios.",        link: "/cms/products",               metadata: { productName: "Risk Management 101", version: "2.1" }, createdAt: ago(400) },

  // -- rahul_anand --
  { userId: USERS.rahul_anand, type: "announcement",   title: "System Update: Notification Engine Live",     message: "The new end-to-end notification system is now active. In-app notifications, email queue, and admin broadcast are fully operational.", link: "/admin/notifications",         metadata: {},                                                     createdAt: ago(2) },
  { userId: USERS.rahul_anand, type: "achievement",    title: "Teaching Milestone: 100 Learners Trained",    message: "Congratulations! You've now trained over 100 learners across all your cohorts. Thank you for your dedication!",                   link: "/instructor/insights",        metadata: { totalLearners: 100 },                                 createdAt: ago(500) },
  { userId: USERS.rahul_anand, type: "deadline",       title: "Content Review Due: Risk Management 101",     message: "The content review for 'Risk Management 101' module updates is due by March 11. Please review and approve the changes.",          link: "/cms/workflow",               metadata: { productName: "Risk Management 101" },                 createdAt: ago(200) },
  { userId: USERS.rahul_anand, type: "reminder",       title: "Studio Import: New Videos Available",         message: "4 new training videos have been processed in the Video Studio. Import them into your CMS courses from the Studio Import page.",     link: "/cms/studio-import",          metadata: { videoCount: 4 },                                      createdAt: ago(150) },
];

async function seed() {
  await client.connect();
  console.log("Connected to PostgreSQL");

  // Clear existing notifications to start fresh
  const delResult = await client.query("DELETE FROM learnhub.notifications");
  console.log(`Cleared ${delResult.rowCount} existing notifications`);

  let inserted = 0;
  for (const n of notifications) {
    await client.query(
      `INSERT INTO learnhub.notifications (user_id, type, title, message, link, is_read, metadata, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [n.userId, n.type, n.title, n.message, n.link, false, JSON.stringify(n.metadata), n.createdAt]
    );
    inserted++;
  }

  console.log(`\n✅ Inserted ${inserted} notifications across all consoles:`);

  // Summary by role
  const learnerIds = [USERS.harichandana_k, USERS.madan_t, USERS.manikanta_r, USERS.pratha_gautam, USERS.sachin_y, USERS.vaibhav_p];
  const adminIds = [USERS.pavan_kallur, USERS.abhimanyu_gautam, USERS.neha_rathore, USERS.rahul_anand];

  const learnerNotifs = notifications.filter(n => learnerIds.includes(n.userId));
  const adminNotifs = notifications.filter(n => adminIds.includes(n.userId));

  console.log(`   📚 Learner Portal:              ${learnerNotifs.length} notifications (${learnerIds.length} learners)`);
  console.log(`   ⚙️  Admin/CMS/Instructor Console: ${adminNotifs.length} notifications (${adminIds.length} admins)`);
  console.log(`\nNotification types used:`);

  const typeCounts = {};
  for (const n of notifications) {
    typeCounts[n.type] = (typeCounts[n.type] || 0) + 1;
  }
  for (const [type, count] of Object.entries(typeCounts)) {
    const icons = { enrollment: "📚", completion: "🎉", achievement: "🏆", announcement: "📢", reminder: "⏰", deadline: "⚠️" };
    console.log(`   ${icons[type] || "•"} ${type}: ${count}`);
  }

  await client.end();
  console.log("\nDone!");
}

seed().catch(err => { console.error(err); process.exit(1); });
