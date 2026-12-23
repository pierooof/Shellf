import nodemailer from 'nodemailer'
import { config } from '../config.ts'

export type SendMail = (mail: { to: string; subject: string; text: string }) => Promise<void>

const transport = nodemailer.createTransport(config.SMTP_URL)

export const sendMail: SendMail = async (mail) => {
  await transport.sendMail({ from: config.MAIL_FROM, ...mail })
}
