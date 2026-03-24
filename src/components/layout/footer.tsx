import { footerConfig } from "./footer.config";

const socialIcons = [
  { key: "discord", href: footerConfig.social.discord, src: "/assets/home/icons/discord.png", alt: "Discord" },
  { key: "instagram", href: footerConfig.social.instagram, src: "/assets/home/icons/instagram.png", alt: "Instagram" },
  { key: "github", href: footerConfig.social.github, src: "/assets/home/icons/github.png", alt: "GitHub" },
  { key: "linkedin", href: footerConfig.social.linkedin, src: "/assets/home/icons/linkedin.png", alt: "LinkedIn" },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {/* Logo & tagline */}
          <div className="sm:col-span-2">
            <img
              src="/assets/chapter-logo.png"
              alt="ACM at UTD"
              className="mb-4 h-8"
            />
            <p className="max-w-xs text-sm text-muted-foreground">
              {footerConfig.tagline}
            </p>
            <div className="mt-4 flex gap-4">
              {socialIcons.map((icon) => (
                <a
                  key={icon.key}
                  href={icon.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="opacity-60 transition hover:opacity-100"
                  aria-label={icon.alt}
                >
                  <img src={icon.src} alt={icon.alt} className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Link sections */}
          {footerConfig.sections.map((section) => (
            <div key={section.title} className="text-right">
              <h3 className="mb-3 text-sm font-semibold">{section.title}</h3>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      {...(link.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="text-sm text-muted-foreground transition hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} ACM at UTD. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            made with &hearts; by acm dev
          </p>
        </div>
      </div>
    </footer>
  );
}
