export default function KantaMascot({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 80 88" fill="none" aria-hidden="true" className={className}>
            <ellipse cx="40" cy="80" rx="23" ry="5" fill="#d9e9ff" />
            <path d="M19 41C7 39 4 62 13 64L23 54M61 41C73 39 76 62 67 64L57 54" fill="#60bfff" />
            <ellipse cx="29" cy="76" rx="10" ry="5" fill="#ffce62" />
            <ellipse cx="51" cy="76" rx="10" ry="5" fill="#ffce62" />
            <path d="M13 44C13 23 24 12 40 12C56 12 67 23 67 44V51C67 69 55 79 40 79C25 79 13 69 13 51V44Z" fill="#65c2ff" />
            <path d="M20 47C20 34 27 27 34 31C38 34 42 34 46 31C53 27 60 34 60 47V54C60 67 52 73 40 73C28 73 20 67 20 54V47Z" fill="white" />
            <circle cx="30" cy="41" r="2.6" fill="#173f65" />
            <circle cx="50" cy="41" r="2.6" fill="#173f65" />
            <ellipse cx="25" cy="47" rx="4.5" ry="2.8" fill="#ffbdcf" />
            <ellipse cx="55" cy="47" rx="4.5" ry="2.8" fill="#ffbdcf" />
            <path d="M35 46Q40 42 45 46L40 52L35 46Z" fill="#ffbd4a" />
            <path d="M37 13C32 5 43 2 46 10" stroke="#149bea" strokeWidth="4" strokeLinecap="round" />
            <path d="M65 10L67 16L73 18L67 20L65 26L63 20L57 18L63 16Z" fill="#ffda77" />
        </svg>
    );
}
