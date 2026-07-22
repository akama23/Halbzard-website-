/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Profile } from '../types';

/**
 * Checks client-side or server-side admin credentials.
 * Utilized by our middleware and route protectors to secure the admin section.
 */
export function checkAdminStatus(profile: Profile | null | undefined): boolean {
  if (!profile) return false;
  return profile.is_admin === true;
}

/**
 * Server-side implementation blueprint for standard Supabase/Next.js routes.
 */
export const serverAdminCheckBlueprint = `
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function checkAdminStatusServer() {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return false;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single();

  return profile?.is_admin === true;
}
`;
