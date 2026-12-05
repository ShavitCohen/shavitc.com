/**
 * Player 1 mode copy. Import only from the lazy WinnerChrome chunk so the
 * winners note and WhatsApp greeting stay out of first-load HTML and JS.
 */
export const winnerHeadline = "Welcome back, Player 1";

export const winnerNote =
  "Thank you for completing the game. Now you know some facts no one else does. You're welcome to reach out and say hi.";

export const winnerShareLine = "I know Shavit better than LinkedIn does";

const WHATSAPP_NUMBER = "972545801898";
const WHATSAPP_TEXT = "Hey Shavit, I completed the game on your website, you are awesome!!!";

export const winnerWhatsAppHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
