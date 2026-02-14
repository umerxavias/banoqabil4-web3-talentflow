import nodemailer from 'nodemailer';

const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const getEmailTemplate = (content: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 20px;
      min-height: 100vh;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 40px 30px;
      text-align: center;
      color: white;
    }
    .header h1 {
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }
    .header p {
      font-size: 14px;
      opacity: 0.9;
      font-weight: 500;
    }
    .content {
      padding: 40px 30px;
    }
    .greeting {
      font-size: 16px;
      color: #2d3748;
      margin-bottom: 20px;
      line-height: 1.6;
    }
    .info-box {
      background: linear-gradient(135deg, #f5f7fa 0%, #e9ecef 100%);
      border-left: 4px solid #667eea;
      padding: 20px;
      border-radius: 8px;
      margin: 25px 0;
    }
    .info-box h3 {
      color: #667eea;
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
    }
    .info-box p {
      color: #2d3748;
      font-size: 16px;
      font-weight: 500;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 14px 40px;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 16px;
      margin: 25px 0;
      transition: transform 0.2s, box-shadow 0.2s;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
    }
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
    }
    .button-container {
      text-align: center;
      margin: 30px 0;
    }
    .score-display {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 12px;
      text-align: center;
      margin: 25px 0;
    }
    .score-display .score-value {
      font-size: 48px;
      font-weight: 700;
      margin: 10px 0;
    }
    .score-display .score-label {
      font-size: 14px;
      opacity: 0.9;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .score-display .percentage {
      font-size: 24px;
      font-weight: 600;
      margin-top: 10px;
    }
    .footer {
      background: #f8f9fa;
      padding: 25px 30px;
      text-align: center;
      border-top: 1px solid #e2e8f0;
    }
    .footer p {
      color: #718096;
      font-size: 13px;
      line-height: 1.6;
      margin: 8px 0;
    }
    .footer-link {
      color: #667eea;
      text-decoration: none;
      font-weight: 600;
    }
    .divider {
      height: 1px;
      background: #e2e8f0;
      margin: 25px 0;
    }
    .highlight {
      color: #667eea;
      font-weight: 600;
    }
    .success-badge {
      display: inline-block;
      background: #10b981;
      color: white;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      margin-left: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    ${content}
  </div>
</body>
</html>
`;

export const sendTestLink = async (email: string, testLink: string, jobTitle: string) => {
  try {
    const transporter = getTransporter();
    const content = `
      <div class="header">
        <h1>🎯 Test Invitation</h1>
        <p>You're invited to showcase your skills</p>
      </div>
      <div class="content">
        <p class="greeting">Hello,</p>
        <p class="greeting">
          We're excited to invite you to take an assessment for the position of <span class="highlight">${jobTitle}</span>. This is a great opportunity to demonstrate your expertise and move forward in our hiring process.
        </p>
        <div class="info-box">
          <h3>📋 Position</h3>
          <p>${jobTitle}</p>
        </div>
        <p class="greeting">
          Click the button below to start your assessment. You'll have a dedicated time window to complete it, so make sure you're in a comfortable environment with a stable internet connection.
        </p>
        <div class="button-container">
          <a href="${testLink}" class="cta-button">Start Assessment</a>
        </div>
        <div class="info-box">
          <h3>⏱️ Important Information</h3>
          <p>This link will remain active for <strong>7 days</strong>. Please complete the assessment within this timeframe. If you have any questions or need assistance, don't hesitate to reach out.</p>
        </div>
        <p class="greeting">
          We wish you the best of luck! We look forward to reviewing your results.
        </p>
        <p class="greeting">
          Best regards,<br>
          <span class="highlight">TalentFlow Team</span>
        </p>
      </div>
      <div class="footer">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>If you didn't expect this email or have concerns, please contact our support team.</p>
      </div>
    `;

    return await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: `🎯 Test Invitation - ${jobTitle}`,
      html: getEmailTemplate(content),
    });
  } catch (error) {
    console.error('Failed to send test link email:', error);
    throw new Error('Failed to send test link email');
  }
};

export const sendEmployeeAssessmentLink = async (email: string, employeeName: string, assessmentTitle: string, testLink: string) => {
  try {
    const transporter = getTransporter();
    const content = `
      <div class="header">
        <h1>📚 Assessment Assignment</h1>
        <p>A new learning opportunity awaits</p>
      </div>
      <div class="content">
        <p class="greeting">Hi <span class="highlight">${employeeName}</span>,</p>
        <p class="greeting">
          We're pleased to assign you a new assessment as part of your professional development journey. This assessment is designed to help you grow and showcase your capabilities.
        </p>
        <div class="info-box">
          <h3>📖 Assessment Title</h3>
          <p>${assessmentTitle}</p>
        </div>
        <p class="greeting">
          This is a great opportunity to challenge yourself and demonstrate your knowledge. Take your time, stay focused, and do your best!
        </p>
        <div class="button-container">
          <a href="${testLink}" class="cta-button">Begin Assessment</a>
        </div>
        <div class="info-box">
          <h3>💡 Tips for Success</h3>
          <p>
            • Find a quiet, distraction-free environment<br>
            • Ensure a stable internet connection<br>
            • Read each question carefully before answering<br>
            • Manage your time wisely throughout the assessment
          </p>
        </div>
        <p class="greeting">
          We believe in your abilities and are confident you'll do great. If you have any questions or need technical support, please don't hesitate to reach out.
        </p>
        <p class="greeting">
          Best of luck!<br>
          <span class="highlight">TalentFlow Team</span>
        </p>
      </div>
      <div class="footer">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>For support, contact our team or visit our help center.</p>
      </div>
    `;

    return await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: `📚 Assessment Assignment - ${assessmentTitle}`,
      html: getEmailTemplate(content),
    });
  } catch (error) {
    console.error('Failed to send employee assessment email:', error);
    throw new Error('Failed to send employee assessment email');
  }
};

export const sendResultEmail = async (email: string, score: number, totalPoints: number) => {
  try {
    const transporter = getTransporter();
    const percentage = ((score / totalPoints) * 100).toFixed(2);
    const performanceLevel = parseInt(percentage) >= 80 ? 'Excellent' : parseInt(percentage) >= 60 ? 'Good' : 'Needs Improvement';
    const performanceColor = parseInt(percentage) >= 80 ? '#10b981' : parseInt(percentage) >= 60 ? '#f59e0b' : '#ef4444';

    const content = `
      <div class="header">
        <h1>✅ Assessment Complete</h1>
        <p>Your results are ready</p>
      </div>
      <div class="content">
        <p class="greeting">Hello,</p>
        <p class="greeting">
          Thank you for completing your assessment! We've evaluated your responses and compiled your results below.
        </p>
        <div class="score-display">
          <div class="score-label">Your Score</div>
          <div class="score-value">${score}/${totalPoints}</div>
          <div class="percentage">${percentage}%</div>
          <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid rgba(255,255,255,0.2);">
            <span style="background: rgba(255,255,255,0.2); padding: 6px 16px; border-radius: 20px; font-size: 14px; font-weight: 600;">
              ${performanceLevel}
            </span>
          </div>
        </div>
        <div class="info-box">
          <h3>📊 Performance Summary</h3>
          <p>
            You scored <strong>${percentage}%</strong> on this assessment. 
            ${parseInt(percentage) >= 80 ? 'Excellent work! Your performance demonstrates strong mastery of the material.' : 
              parseInt(percentage) >= 60 ? 'Good effort! You have a solid understanding of the key concepts.' : 
              'Keep practicing! Review the material and try again to improve your score.'}
          </p>
        </div>
        <div class="divider"></div>
        <p class="greeting">
          We appreciate your effort and commitment to continuous learning. Your results have been recorded and will be reviewed by our team.
        </p>
        <p class="greeting">
          If you have any questions about your results or would like feedback, please feel free to reach out to us.
        </p>
        <p class="greeting">
          Thank you for your participation!<br>
          <span class="highlight">TalentFlow Team</span>
        </p>
      </div>
      <div class="footer">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>For any inquiries, contact our support team.</p>
      </div>
    `;

    return await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: `✅ Your Assessment Results - ${percentage}%`,
      html: getEmailTemplate(content),
    });
  } catch (error) {
    console.error('Failed to send result email:', error);
    throw new Error('Failed to send result email');
  }
};

export const sendPasswordResetEmail = async (email: string, name: string, resetLink: string) => {
  try {
    const transporter = getTransporter();
    const content = `
      <div class="header">
        <h1>🔐 Password Reset Request</h1>
        <p>Secure your account</p>
      </div>
      <div class="content">
        <p class="greeting">Hi <span class="highlight">${name}</span>,</p>
        <p class="greeting">
          We received a request to reset your password. If you didn't make this request, you can safely ignore this email. Your account remains secure.
        </p>
        <div class="info-box">
          <h3>⏱️ Link Expiration</h3>
          <p>This reset link will expire in <strong>1 hour</strong>. Please reset your password promptly.</p>
        </div>
        <p class="greeting">
          Click the button below to create a new password:
        </p>
        <div class="button-container">
          <a href="${resetLink}" class="cta-button">Reset Password</a>
        </div>
        <div class="info-box">
          <h3>🛡️ Security Tips</h3>
          <p>
            • Use a strong, unique password<br>
            • Include uppercase and lowercase letters<br>
            • Add numbers and special characters<br>
            • Never share your password with anyone
          </p>
        </div>
        <p class="greeting">
          If you didn't request a password reset or have any concerns about your account security, please contact our support team immediately.
        </p>
        <p class="greeting">
          Stay secure!<br>
          <span class="highlight">TalentFlow Team</span>
        </p>
      </div>
      <div class="footer">
        <p>This is an automated message. Please do not reply to this email.</p>
        <p>For security concerns, contact our support team right away.</p>
      </div>
    `;

    return await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: email,
      subject: '🔐 Password Reset Request - TalentFlow',
      html: getEmailTemplate(content),
    });
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    throw new Error('Failed to send password reset email');
  }
};
