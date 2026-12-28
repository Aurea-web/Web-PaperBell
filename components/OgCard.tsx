export function OgCard({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const titleSize = title.length > 45 ? 54 : 72;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#050816",
        color: "#f8fafc",
        padding: "64px",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: "-190px",
          left: "330px",
          width: "540px",
          height: "540px",
          borderRadius: "9999px",
          backgroundColor: "rgba(251, 191, 36, 0.16)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: "-220px",
          left: "80px",
          width: "420px",
          height: "420px",
          borderRadius: "9999px",
          backgroundColor: "rgba(56, 189, 248, 0.10)",
        }}
      />
      <div
        style={{
          display: "flex",
          fontSize: "28px",
          letterSpacing: "8px",
          color: "#fcd34d",
          fontWeight: 700,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "28px",
          fontSize: `${titleSize}px`,
          lineHeight: 1.12,
          fontWeight: 800,
          textAlign: "center",
          maxWidth: "1040px",
          color: "#fef3c7",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "30px",
          fontSize: "34px",
          lineHeight: 1.3,
          textAlign: "center",
          maxWidth: "980px",
          color: "#cbd5e1",
        }}
      >
        {subtitle}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "40px",
          width: "130px",
          height: "7px",
          borderRadius: "4px",
          backgroundColor: "#fbbf24",
        }}
      />
    </div>
  );
}
