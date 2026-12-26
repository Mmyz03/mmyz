export default function Artwork({
  art,
}: {
  art: "voice" | "facility" | "recognition" | "tables";
}) {
  if (art === "tables")
    return (
      <figure className="tables">
        <svg viewBox="0 0 700 450" aria-hidden="true">
          <defs>
            <g id="cover" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle r="84" />
              <circle r="76" />
              <circle r="59" />
              <path d="M-104 -53v28q0 12 9 12t9-12v-28m-9 0V53m197 0V-53q-16 8-16 52h16" />
            </g>
          </defs>
          <g transform="translate(350 225) rotate(-14)">
            {Array.from({ length: 15 }, (_, i) => (
              <use
                key={i}
                href="#cover"
                x={((i % 5) - 2) * 252}
                y={(Math.floor(i / 5) - 1) * 206}
                opacity={i === 7 ? 1 : 0.28}
              />
            ))}
            <circle r="50" fill="currentColor" />
          </g>
        </svg>
        <figcaption>Table settings · Illustration</figcaption>
      </figure>
    );
  if (art === "recognition")
    return (
      <figure className="recognition">
        <svg
          viewBox="0 0 700 450"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          {Array.from({ length: 33 }, (_, i) => (
            <ellipse
              key={i}
              cx="350"
              cy="219"
              rx={Math.abs(16 - i) * 6.8 + 2}
              ry="143"
              transform={"rotate(" + (i - 16) * 1.6 + " 350 219)"}
              opacity=".45"
            />
          ))}
          <path
            d="M230 54h-50v50m0 226v50h50m240 0h50v-50m0-226V54h-50M120 223H580"
            strokeWidth="2"
          />
          {[260, 313, 350, 387, 440].map((x) => (
            <circle key={x} cx={x} cy="223" r="4" fill="currentColor" />
          ))}
        </svg>
        <figcaption>Face matching · Illustration</figcaption>
      </figure>
    );
  const voice = art === "voice";
  return (
    <figure className={voice ? "voice" : "facility"}>
      <svg viewBox="0 0 700 450" aria-hidden="true">
        {voice
          ? Array.from({ length: 117 }, (_, i) => {
              const a =
                12 +
                Math.abs(Math.sin(i * 0.19) * Math.cos(i * 0.047)) *
                  155 *
                  Math.sin((i / 117) * Math.PI);
              return (
                <path
                  key={i}
                  d={"M" + (60 + i * 5) + " " + (225 - a) + "v" + a * 2}
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              );
            })
          : Array.from({ length: 26 }, (_, i) => (
              <path
                key={i}
                d="M150 15H550L675 140V310L550 435H150L25 310V140Z"
                fill="none"
                stroke="#f45338"
                strokeWidth={i % 5 ? 1 : 6}
                transform={
                  "translate(350 225) scale(" +
                  Math.pow(0.89, i) +
                  ") translate(-350 -225)"
                }
              />
            ))}
      </svg>
      <figcaption>
        {voice ? "Voice waveform" : "Asterion corridor"} · Illustration
      </figcaption>
    </figure>
  );
}
