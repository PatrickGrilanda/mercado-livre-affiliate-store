export async function shareProduct(input: { title: string; text?: string; url: string }) {
  if (navigator.share) {
    await navigator.share(input);
    return;
  }

  await navigator.clipboard.writeText(input.url);
}
