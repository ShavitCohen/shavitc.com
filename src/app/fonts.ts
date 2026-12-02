import localFont from "next/font/local";

export const monaSans = localFont({
  src: "../fonts/MonaSans-latin-wdth-wght.woff2",
  variable: "--font-mona",
  display: "optional",
  preload: true,
  weight: "500 720",
  declarations: [{ prop: "font-stretch", value: "92% 108%" }],
});

export const newsreader = localFont({
  src: "../fonts/Newsreader-latin-opsz-wght.woff2",
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
  weight: "380 400",
});
