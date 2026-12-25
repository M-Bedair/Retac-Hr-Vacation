/* From Uiverse.io by Nawsome - https://uiverse.io/Nawsome/wet-mayfly-23
   MIT License, Copyright (c) Nawsome */
import './SignInLoader.css'

export default function SignInLoader({ label }) {
  return (
    <div role="status" className="sign-in-pending">
      <div aria-hidden="true" dir="ltr" className="wheel-and-hamster">
        <div className="wheel" />
        <div className="hamster">
          <div className="hamster__body">
            <div className="hamster__head">
              <div className="hamster__ear" />
              <div className="hamster__eye" />
              <div className="hamster__nose" />
            </div>
            <div className="hamster__limb hamster__limb--fr" />
            <div className="hamster__limb hamster__limb--fl" />
            <div className="hamster__limb hamster__limb--br" />
            <div className="hamster__limb hamster__limb--bl" />
            <div className="hamster__tail" />
          </div>
        </div>
        <div className="spoke" />
      </div>
      <span className="text-sm font-bold text-ink-900">{label}</span>
    </div>
  )
}
