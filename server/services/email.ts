import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || ''
  }
});

export async function sendPasswordResetEmail(email: string, newPassword: string) {
  try {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: email,
      subject: 'ElseCoin Wallet - Password Reset',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563EB;">Password Reset - ElseCoin Wallet</h2>
          <p>Your password has been reset successfully.</p>
          <p><strong>Your new temporary password is:</strong></p>
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; font-family: monospace; font-size: 18px; margin: 20px 0;">
            ${newPassword}
          </div>
          <p style="color: #ef4444;"><strong>Important:</strong> Please change this password immediately after logging in.</p>
          <p>If you did not request this password reset, please contact our support team immediately.</p>
          <hr style="margin: 30px 0; border: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 12px;">
            This is an automated message from ElseCoin Wallet. Please do not reply to this email.
          </p>
        </div>
      `
    });
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error('Failed to send email');
  }
}

export async function sendKycNotification(email: string, status: 'approved' | 'rejected', notes?: string) {
  try {
    const subject = status === 'approved' ? 'KYC Approved' : 'KYC Rejected';
    const statusColor = status === 'approved' ? '#10b981' : '#ef4444';
    
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: email,
      subject: `ElseCoin Wallet - ${subject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${statusColor};">KYC ${status.charAt(0).toUpperCase() + status.slice(1)} - ElseCoin Wallet</h2>
          <p>Your KYC verification has been <strong style="color: ${statusColor};">${status}</strong>.</p>
          ${notes ? `<p><strong>Notes:</strong> ${notes}</p>` : ''}
          <p>You can now access all features of your ElseCoin wallet.</p>
          <hr style="margin: 30px 0; border: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 12px;">
            This is an automated message from ElseCoin Wallet. Please do not reply to this email.
          </p>
        </div>
      `
    });
  } catch (error) {
    console.error('Email sending failed:', error);
  }
}
