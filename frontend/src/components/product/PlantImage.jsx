function cloudinaryImage(source, width) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || url.search ||
        !/^\/[^/]+\/image\/upload\/v\d+\//.test(url.pathname)) return source;
    url.pathname = url.pathname.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
    return url.href;
  } catch {
    return source;
  }
}

export default function PlantImage({ src, widths, sizes, priority = false, ...props }) {
  const variants = widths.map(width => cloudinaryImage(src, width));
  const transformed = variants[0] !== src;
  const imageSet = transformed ? variants.map((url, index) => `${url} ${widths[index]}w`).join(', ') : undefined;

  return (
    <img
      {...props}
      src={transformed ? variants.at(-1) : src}
      srcSet={imageSet}
      sizes={imageSet ? sizes : undefined}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
    />
  );
}
