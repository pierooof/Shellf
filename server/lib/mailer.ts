import nodemailer from 'nodemailer'
import { config } from '../config.ts'

export type SendMail = (mail: { to: string; subject: string; text: string }) => Promise<void>

const sendWithResend: SendMail = async (mail) => {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      // Resend rechaza las peticiones sin User-Agent.
      'User-Agent': 'Shellf',
    },
    body: JSON.stringify({ from: config.MAIL_FROM, ...mail }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Resend respondió ${response.status}: ${await response.text()}`)
}

function smtpSender(): SendMail {
  const transport = nodemailer.createTransport(config.SMTP_URL)
  return async (mail) => {
    await transport.sendMail({ from: config.MAIL_FROM, ...mail })
  }
}

export const sendMail = config.RESEND_API_KEY ? sendWithResend : smtpSender()
