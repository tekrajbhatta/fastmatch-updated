/** An email address. Too long for its line, it goes on after the @, not in the middle of ".com". */
export default function EmailText({ children: address }: { children: string }) {
  const at = address.indexOf('@') + 1;
  return <span className="[overflow-wrap:anywhere]">{address.slice(0, at)}<wbr />{address.slice(at)}</span>;
}
