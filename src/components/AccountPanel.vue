<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useAccount } from '../composables/useAccount'
import AppModal from './AppModal.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ syncStatus: string; pendingCount: number; canImport: boolean; guestEntries: number }>()
const emit = defineEmits<{ close: []; importGuest: []; retry: [] }>()
const { t, locale } = useI18n()
const { user, ready, busy, error, configured, login, logout } = useAccount()
const googleLogo = `${import.meta.env.BASE_URL}google-g.png`
</script>

<template>
  <AppModal :title="t('accountTitle')" @close="emit('close')">
    <div class="form-body account-body">
      <template v-if="user">
        <div class="account-identity"><span class="account-avatar">{{ (user.displayName || user.email || '?').slice(0,1).toUpperCase() }}</span><div><h3>{{ user.displayName || t('accountTitle') }}</h3><p>{{ user.email }}</p></div></div>
        <div class="account-sync" :class="{ 'sync-error': syncStatus === 'error' }"><AppIcon :name="syncStatus === 'synced' ? 'check' : 'cloud'" /><div><strong>{{ t('sync_' + syncStatus) }}</strong><p v-if="pendingCount">{{ t('accountPending',{count:pendingCount}) }}</p></div><button v-if="syncStatus === 'error' || syncStatus === 'pending'" type="button" class="text-button" @click="emit('retry')">{{ t('accountRetry') }}</button></div>
        <section v-if="canImport" class="account-import"><h3>{{ t('accountImportTitle') }}</h3><p>{{ t('accountImportDescription',{count:guestEntries}) }}</p><button type="button" class="primary-button" :disabled="syncStatus === 'syncing'" @click="emit('importGuest')"><AppIcon name="cloud" :size="18" />{{ t('accountImport') }}</button></section>
        <p class="muted small">{{ t('accountPrivacy') }}</p>
        <button type="button" class="secondary-button account-logout" :disabled="busy" @click="logout">{{ t('accountLogout') }}</button>
      </template>
      <template v-else>
        <div class="account-welcome"><span class="account-welcome-icon"><AppIcon name="cloud" :size="32" /></span><h3>{{ t('accountWelcomeTitle') }}</h3><p>{{ t('accountWelcomeDescription') }}</p></div>
        <button v-if="configured" type="button" class="primary-button google-login" :disabled="busy || !ready" @click="login(locale)"><img :src="googleLogo" alt="" width="20" height="20" aria-hidden="true">{{ busy ? t('accountSigningIn') : t('accountGoogleLogin') }}</button>
        <p v-else class="error-message">{{ t('accountNotConfigured') }}</p>
        <p class="muted small">{{ t('accountGuestDescription') }}</p>
      </template>
      <p v-if="error" role="alert" class="error-message">{{ t(error) }}</p>
    </div>
  </AppModal>
</template>

<style scoped>
.account-body { gap:20px; }
.account-identity { display:flex; align-items:center; gap:13px; min-width:0; }
.account-avatar { display:grid; place-items:center; width:48px; height:48px; border-radius:50%; flex-shrink:0; background:#164e3c; color:#6ee7b7; font-size:22px; font-weight:600; }
.account-identity h3 { font-size:16px; overflow-wrap:anywhere; }
.account-identity p { font-size:12px; color:#a1a1aa; margin-top:4px; overflow-wrap:anywhere; }
.account-sync { display:flex; align-items:center; gap:10px; padding:14px; border:1px solid #245443; border-radius:10px; background:#102820; color:#6ee7b7; }
.account-sync>div { flex:1; }
.account-sync strong { font-size:12px; font-weight:550; }
.account-sync p { color:#a1a1aa; font-size:11px; margin-top:4px; }
.sync-error { border-color:#74333e; background:#2d191e; color:#fda4af; }
.account-import { padding:17px; border:1px solid #3f3f46; border-radius:11px; background:#101012; }
.account-import h3 { font-size:14px; }
.account-import p { color:#a1a1aa; font-size:12px; line-height:1.8; margin:8px 0 15px; }
.account-welcome { text-align:center; padding:4px 12px; }
.account-welcome-icon { display:grid; place-items:center; width:66px; height:66px; margin:0 auto 17px; color:#34d399; background:#102820; border-radius:18px; }
.account-welcome h3 { font-size:19px; }
.account-welcome p { font-size:12px; line-height:1.9; color:#a1a1aa; margin-top:9px; }
.google-login { width:100%; min-height:48px; font-size:13px; background:#fff; color:#1f1f1f; border:1px solid #747775; gap:12px; box-shadow:none; }
.google-login:hover { background:#f2f2f2; }
.google-login img { object-fit:contain; }
.account-logout { align-self:flex-start; }
</style>
