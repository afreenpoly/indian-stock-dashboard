import "./style.css";
export const metadata = {
  title: "Kosha · Investment tracker",
  description: "Private investment tracking in Indian rupees",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
