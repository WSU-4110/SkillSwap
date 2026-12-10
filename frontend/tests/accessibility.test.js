const fs = require("fs");
const path = require("path");

const frontend = path.join(__dirname, "..");

const pages = [
    "browse.html",
    "create-account.html",
    "edit-profile.html",
    "forgot-password.html",
    "home.html",
    "login.html",
    "meetings.html",
    "messages.html",
    "profile.html",
    "rankings.html",
    "requests.html",
    "user-profile.html"
];

function readPage(page) {
    const html = fs.readFileSync(
        path.join(frontend, page), "utf8"
    );

    return new DOMParser().parseFromString(
        html, "text/html"
    );
}

test.each(pages)("%s has a valid skip link", page => {
    const doc = readPage(page);
    const link = doc.querySelector(".skip-link");

    expect(link).not.toBeNull();

    const id = link.getAttribute("href").slice(1);
    const target = doc.getElementById(id);

    expect(target).not.toBeNull();
    expect(target.getAttribute("tabindex")).toBe("-1");
    expect(doc.querySelectorAll('[id="' + id + '"]'))
        .toHaveLength(1);
    expect(target.matches('main, [role="main"]'))
        .toBe(true);
});

test.each([...pages, "index.html"])(
    "%s includes accessibility styling", page => {
        const doc = readPage(page);

        expect(doc.querySelector(
            'link[href="css/accessibility.css"]'
        )).not.toBeNull();
    }
);

const css = fs.readFileSync(
    path.join(frontend, "css/accessibility.css"),
    "utf8"
);

test("includes visible keyboard focus styling", () => {
    expect(css).toContain(":focus-visible");
});

test("includes reduced motion support", () => {
    expect(css).toContain("prefers-reduced-motion");
});

test("includes mobile input styling", () => {
    expect(css).toContain("max-width: 600px");
    expect(css).toContain("font-size: 16px");
});

test("reveals the skip link when focused", () => {
    expect(css).toContain(".skip-link:focus");
});
