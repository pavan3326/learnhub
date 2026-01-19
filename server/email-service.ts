import { storage } from "./storage";
import type { InsertEmailNotification, EmailNotification, User } from "@shared/schema";

export interface EmailTemplate {
  subject: string;
  bodyHtml: string;
  bodyText?: string;
}

export class EmailService {
  private sendgridApiKey?: string;
  private resendApiKey?: string;
  private fromEmail: string;
  private fromName: string;

  constructor() {
    this.sendgridApiKey = process.env.SENDGRID_API_KEY;
    this.resendApiKey = process.env.RESEND_API_KEY;
    this.fromEmail = process.env.EMAIL_FROM || "noreply@learnhub.com";
    this.fromName = process.env.EMAIL_FROM_NAME || "LearnHub";
  }

  private get isConfigured(): boolean {
    return !!(this.sendgridApiKey || this.resendApiKey);
  }

  private async sendViaSendGrid(to: string, subject: string, htmlContent: string, textContent?: string): Promise<boolean> {
    if (!this.sendgridApiKey) return false;

    try {
      const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.sendgridApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: to }] }],
          from: { email: this.fromEmail, name: this.fromName },
          subject,
          content: [
            ...(textContent ? [{ type: "text/plain", value: textContent }] : []),
            { type: "text/html", value: htmlContent },
          ],
        }),
      });
      return response.ok;
    } catch (error) {
      console.error("SendGrid error:", error);
      return false;
    }
  }

  private async sendViaResend(to: string, subject: string, htmlContent: string): Promise<boolean> {
    if (!this.resendApiKey) return false;

    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `${this.fromName} <${this.fromEmail}>`,
          to: [to],
          subject,
          html: htmlContent,
        }),
      });
      return response.ok;
    } catch (error) {
      console.error("Resend error:", error);
      return false;
    }
  }

  async sendEmail(notification: EmailNotification): Promise<boolean> {
    if (!this.isConfigured) {
      console.log(`[Email] Would send to ${notification.recipientEmail}: ${notification.subject}`);
      return true;
    }

    let success = false;
    if (this.sendgridApiKey) {
      success = await this.sendViaSendGrid(
        notification.recipientEmail,
        notification.subject,
        notification.bodyHtml,
        notification.bodyText || undefined
      );
    } else if (this.resendApiKey) {
      success = await this.sendViaResend(
        notification.recipientEmail,
        notification.subject,
        notification.bodyHtml
      );
    }

    return success;
  }

  async queueNotification(data: InsertEmailNotification): Promise<EmailNotification> {
    return await storage.createEmailNotification(data);
  }

  async processQueue(): Promise<{ sent: number; failed: number }> {
    const pending = await storage.getPendingEmailNotifications(10);
    let sent = 0;
    let failed = 0;

    for (const notification of pending) {
      const success = await this.sendEmail(notification);
      if (success) {
        await storage.markEmailSent(notification.notificationId);
        sent++;
      } else {
        await storage.markEmailFailed(notification.notificationId, "Send failed");
        failed++;
      }
    }

    return { sent, failed };
  }

  generateWelcomeEmail(user: User): EmailTemplate {
    return {
      subject: `Welcome to LearnHub, ${user.name}!`,
      bodyHtml: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #1a56db;">Welcome to LearnHub!</h1>
          <p>Hi ${user.name},</p>
          <p>Your account has been created successfully. You can now access our learning platform.</p>
          <p>Get started by exploring our course catalog and enrolling in courses that interest you.</p>
          <a href="${process.env.APP_URL || 'http://localhost:5000'}/catalog" 
             style="display: inline-block; padding: 12px 24px; background-color: #1a56db; color: white; text-decoration: none; border-radius: 6px;">
            Browse Courses
          </a>
          <p style="margin-top: 24px; color: #666;">Happy learning!</p>
        </div>
      `,
      bodyText: `Welcome to LearnHub, ${user.name}! Your account has been created successfully.`,
    };
  }

  generateEnrollmentEmail(user: User, courseName: string): EmailTemplate {
    return {
      subject: `You're enrolled in: ${courseName}`,
      bodyHtml: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #1a56db;">You're Enrolled!</h1>
          <p>Hi ${user.name},</p>
          <p>Great news! You've been enrolled in <strong>${courseName}</strong>.</p>
          <p>You can start learning right away by clicking the button below.</p>
          <a href="${process.env.APP_URL || 'http://localhost:5000'}/my-learning" 
             style="display: inline-block; padding: 12px 24px; background-color: #1a56db; color: white; text-decoration: none; border-radius: 6px;">
            Start Learning
          </a>
          <p style="margin-top: 24px; color: #666;">Happy learning!</p>
        </div>
      `,
      bodyText: `You've been enrolled in ${courseName}. Start learning now!`,
    };
  }

  generateCompletionEmail(user: User, courseName: string): EmailTemplate {
    return {
      subject: `Congratulations! You completed: ${courseName}`,
      bodyHtml: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #059669;">Congratulations! 🎉</h1>
          <p>Hi ${user.name},</p>
          <p>You've successfully completed <strong>${courseName}</strong>!</p>
          <p>Keep up the great work! Check out more courses to continue your learning journey.</p>
          <a href="${process.env.APP_URL || 'http://localhost:5000'}/catalog" 
             style="display: inline-block; padding: 12px 24px; background-color: #059669; color: white; text-decoration: none; border-radius: 6px;">
            Explore More Courses
          </a>
        </div>
      `,
      bodyText: `Congratulations! You've completed ${courseName}.`,
    };
  }

  generateCredentialEmail(user: User, credentialName: string, credentialType: "certification" | "badge"): EmailTemplate {
    return {
      subject: `You've earned a ${credentialType}: ${credentialName}`,
      bodyHtml: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #7c3aed;">You've Earned a ${credentialType === 'certification' ? 'Certification' : 'Badge'}! 🏆</h1>
          <p>Hi ${user.name},</p>
          <p>Congratulations! You've earned <strong>${credentialName}</strong>.</p>
          <p>View your credentials in your profile.</p>
          <a href="${process.env.APP_URL || 'http://localhost:5000'}/credentials" 
             style="display: inline-block; padding: 12px 24px; background-color: #7c3aed; color: white; text-decoration: none; border-radius: 6px;">
            View My Credentials
          </a>
        </div>
      `,
      bodyText: `You've earned a ${credentialType}: ${credentialName}!`,
    };
  }
}

export const emailService = new EmailService();
