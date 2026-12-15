function copyWithTextarea(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.classList.add("visually-hidden");
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    copyWithTextarea(text);
  }
}
