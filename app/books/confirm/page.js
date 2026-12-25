import Confirm from "./Confirm";

export const metadata = {
  title: "Confirm your email | Devendra Mulewa",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <h1 className="page-head">Confirm your email</h1>
      <p>Select the button to confirm your email and download the book.</p>
      <Confirm />
    </>
  );
}
