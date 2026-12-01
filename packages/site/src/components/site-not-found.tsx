import charlesImage from '../assets/charles.jpg'
import charlesImage2x from '../assets/charles@2x.jpg'
import { HOME_URL } from '../lib/site-links'

export function SiteNotFound() {
  return (
    <>
      <img
        src={charlesImage}
        srcSet={`${charlesImage} 1x, ${charlesImage2x} 2x`}
        alt="A grumpy little frog named Charles"
        className="aspect-14/5 w-full rounded-xl object-cover object-[75%_center]"
      />
      <h1 className="my-4 text-[1.875rem] leading-[1.15] font-extrabold tracking-tight text-ink md:text-5xl lg:text-[3.2rem]">
        Page Not Found
      </h1>
      <p className="mb-4 leading-relaxed text-ink-soft">
        We couldn't find the page you were looking for. This is either because:
      </p>
      <ul className="mb-4 list-disc list-inside leading-relaxed text-ink-soft">
        <li className="mb-2">
          There is an error in the URL entered into your web browser. Please check the URL and try again.
        </li>
        <li className="mb-2">The page you are looking for has been moved or deleted.</li>
      </ul>
      <p className="leading-relaxed text-ink-soft">
        You can return to our homepage by{' '}
        <a href={HOME_URL} className="text-brand underline underline-offset-2">
          clicking here
        </a>
        .
      </p>
    </>
  )
}
