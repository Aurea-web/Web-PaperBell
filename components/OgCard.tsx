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
        background:
          "linear-gradient(180deg, #050816 0%, #070b1f 55%, #1d2350 100%)",
        color: "#f2ede2",
        padding: "64px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: "-210px",
          left: "320px",
          width: "560px",
          height: "560px",
          borderRadius: "9999px",
          background: "rgba(29, 35, 80, 0.85)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          bottom: "-190px",
          left: "90px",
          width: "380px",
          height: "380px",
          borderRadius: "9999px",
          background: "rgba(229, 185, 92, 0.12)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: "120px",
          right: "110px",
          width: "220px",
          height: "220px",
          borderRadius: "9999px",
          background: "rgba(229, 185, 92, 0.1)",
        }}
      />
      <div
        style={{
          display: "flex",
          position: "absolute",
          inset: "28px",
          borderRadius: "28px",
          border: "1px solid rgba(242, 237, 226, 0.14)",
        }}
      />
      <div
        style={{
          display: "flex",
          fontSize: "26px",
          letterSpacing: "9px",
          color: "#e5b95c",
          fontWeight: 700,
        }}
      >
        {eyebrow}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "30px",
          fontSize: `${titleSize}px`,
          lineHeight: 1.08,
          fontWeight: 600,
          textAlign: "center",
          maxWidth: "1040px",
          color: "#f2ede2",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "30px",
          fontSize: "33px",
          lineHeight: 1.35,
          textAlign: "center",
          maxWidth: "980px",
          color: "#a3abcc",
        }}
      >
        {subtitle}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "14px",
          marginTop: "40px",
          color: "#e5b95c",
          fontSize: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "12px",
            height: "12px",
            borderRadius: "9999px",
            background: "#e5b95c",
          }}
        />
        <div
          style={{
            display: "flex",
            width: "130px",
            height: "4px",
            borderRadius: "4px",
            background: "#e5b95c",
          }}
        />
        <div
          style={{
            display: "flex",
            width: "12px",
            height: "12px",
            borderRadius: "9999px",
            background: "#e5b95c",
          }}
        />
      </div>
    </div>
  );
}
