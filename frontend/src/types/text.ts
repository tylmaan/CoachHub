const LETTERS_WITHOUT_DECOMPOSITION: Record<string, string> = {
    "ł": "l",
    "ø": "o",
    "đ": "d",
};

export function normalizeText(value: string): string {
    return value
        .toLowerCase()
        .replace(/[łøđ]/g, (letter) => LETTERS_WITHOUT_DECOMPOSITION[letter])
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}