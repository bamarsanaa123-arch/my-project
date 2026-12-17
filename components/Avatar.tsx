export default function Avatar({ url, name, size = 36 }: { url?: string | null; name: string; size?: number }) {
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {url ? <img src={url} alt="" width={size} height={size} /> : (name.trim()[0] ?? '?').toUpperCase()}
    </span>
  );
}
