import { userProfileService } from '@/services/userProfileService';
import { openChatWithMerchant } from '@/utils/chatNavigation';
import { User } from '@/types';

/** Comercios demo enlazados a usuarios del chat */
const SELLER_USER_IDS: Record<string, string> = {
  'Sabor Pacífico': '4',
  'Artesanías Chocoanas': '5',
};

function sellerToMerchantId(sellerName: string): string {
  return SELLER_USER_IDS[sellerName] ?? `merchant-${sellerName.toLowerCase().replace(/\s+/g, '-')}`;
}

export async function openChatWithSeller(currentUser: User, sellerName: string): Promise<void> {
  const merchantId = sellerToMerchantId(sellerName);
  const existing = await userProfileService.getProfile(merchantId);

  const profile =
    existing ??
    ({
      id: merchantId,
      name: sellerName,
      city: currentUser.city,
      userType: 'comerciante' as const,
      bio: `Comercio · ${sellerName}`,
    });

  await openChatWithMerchant(currentUser, profile);
}
