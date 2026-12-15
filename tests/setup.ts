import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Allow server-only DAL modules to be unit-tested cleanly inside Vitest
vi.mock('server-only', () => ({}));
