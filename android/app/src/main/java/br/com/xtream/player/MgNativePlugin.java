package br.com.xtream.player;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.os.Build;
import android.app.UiModeManager;
import android.content.res.Configuration;
import android.provider.Settings;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * MGPLAYTV - Ponte JS -> player nativo.
 * JS: Capacitor.Plugins.MGNative.play({ payload: JSON }) -> resolve { index } ao voltar.
 */
@CapacitorPlugin(name = "MGNative")
public class MgNativePlugin extends Plugin {

    // ===== Preview nativo da TV ao Vivo (Fire TV: o video da WebView nao mostra imagem) =====
    private NativePreview preview;

    private void runOnUi(Runnable r) {
        if (getActivity() != null) getActivity().runOnUiThread(r);
    }

    @PluginMethod
    public void previewCaps(PluginCall pluginCall) {
        // Fire TV sempre usa o preview nativo. Nas boxes fracas (modo leve) tambem:
        // o video da WebView com hls.js pesa demais no processador delas.
        boolean lite = Boolean.TRUE.equals(pluginCall.getBoolean("lite", false));
        JSObject r = new JSObject();
        r.put("native", NativePreview.isFireTv() || lite);
        pluginCall.resolve(r);
    }

    /** Aparelho fraco? (pouca memoria, so 32 bits ou marcado pelo Android como "low RAM") */
    @PluginMethod
    public void perf(PluginCall call) {
        JSObject r = new JSObject();
        long totalMb = 0;
        boolean lowRam = false;
        try {
            ActivityManager am = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
            if (am != null) {
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                am.getMemoryInfo(mi);
                totalMb = mi.totalMem / (1024L * 1024L);
                lowRam = am.isLowRamDevice();
            }
        } catch (Throwable ignored) {
        }
        boolean only32 = Build.SUPPORTED_64_BIT_ABIS == null || Build.SUPPORTED_64_BIT_ABIS.length == 0;
        int cores = Runtime.getRuntime().availableProcessors();
        // "2 GB" nessas boxes aparece como ~1,8-1,9 GB; ate 2,6 GB conta como fraco.
        boolean weak = lowRam || (totalMb > 0 && totalMb <= 2660) || only32 || cores <= 2;
        r.put("weak", weak);
        r.put("ramMb", totalMb);
        r.put("lowRam", lowRam);
        r.put("only32", only32);
        r.put("cores", cores);
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
        r.put("board", Build.HARDWARE + " " + Build.BOARD);
        call.resolve(r);
    }

    @PluginMethod
    public void previewPlay(PluginCall pluginCall) {
        String url = pluginCall.getString("url");
        if (url == null || url.isEmpty()) {
            pluginCall.reject("url vazia");
            return;
        }
        double x = pluginCall.getDouble("x", 0.0);
        double y = pluginCall.getDouble("y", 0.0);
        double w = pluginCall.getDouble("w", 0.0);
        double h = pluginCall.getDouble("h", 0.0);
        double vw = pluginCall.getDouble("vw", 0.0);
        runOnUi(() -> {
            try {
                if (preview == null) {
                    preview = new NativePreview(getActivity(), getBridge().getWebView(), (state, detail) -> {
                        JSObject ev = new JSObject();
                        ev.put("state", state);
                        ev.put("detail", detail);
                        notifyListeners("previewState", ev);
                    });
                }
                preview.play(url, x, y, w, h, vw);
                pluginCall.resolve();
            } catch (Exception e) {
                pluginCall.reject("previewPlay: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void previewVisible(PluginCall pluginCall) {
        boolean visible = Boolean.TRUE.equals(pluginCall.getBoolean("visible", true));
        runOnUi(() -> {
            if (preview != null) preview.setVisible(visible);
        });
        pluginCall.resolve();
    }

    @PluginMethod
    public void previewStop(PluginCall pluginCall) {
        runOnUi(() -> {
            if (preview != null) preview.stop();
        });
        pluginCall.resolve();
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        runOnUi(() -> {
            if (preview != null) preview.stop();
        });
        JSObject st = new JSObject();
        st.put("state", "stopped");
        notifyListeners("previewState", st);
    }

    /** 1º passo: recebe a lista (pode ter milhares de canais) e guarda em memória. */
    @PluginMethod
    public void load(PluginCall call) {
        String payload = call.getString("payload");
        if (payload == null) {
            call.reject("payload vazio");
            return;
        }
        PlayerActivity.pendingPayload = payload;
        call.resolve();
    }

    /** 2º passo: abre o player. A chamada leva só dados pequenos, pois o Capacitor
     *  guarda os dados dela no estado salvo da tela (limite de ~500 KB do Android). */
    @PluginMethod
    public void play(PluginCall call) {
        if (PlayerActivity.pendingPayload == null) {
            call.reject("lista não carregada");
            return;
        }
        Intent intent = new Intent(getContext(), PlayerActivity.class);
        runOnUi(() -> {
            if (preview != null) preview.stop();
        });
        startActivityForResult(call, intent, "onPlayerClosed");
    }

    /**
     * MGPLAYER: identidade do aparelho.
     * MAC e segredo derivam do ANDROID_ID (fixo para este app neste aparelho, mesmo reinstalando).
     * O segredo prova ao painel que o MAC é deste aparelho; nunca é mostrado na tela.
     */
    @PluginMethod
    public void identity(PluginCall call) {
        try {
            String androidId = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
            if (androidId == null || androidId.isEmpty()) androidId = Build.FINGERPRINT + Build.SERIAL;
            byte[] m = sha256("mgplayer-mac:" + androidId);
            m[0] = (byte) ((m[0] & 0xFC) | 0x02); // endereço "local" (não colide com MAC real de fábrica)
            StringBuilder mac = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                if (i > 0) mac.append(':');
                mac.append(String.format("%02X", m[i] & 0xFF));
            }
            byte[] s = sha256("mgplayer-secret:" + androidId + ":" + getContext().getPackageName());
            StringBuilder secret = new StringBuilder();
            for (byte b : s) secret.append(String.format("%02x", b & 0xFF));
            UiModeManager ui = (UiModeManager) getContext().getSystemService(Context.UI_MODE_SERVICE);
            boolean tv = ui != null && ui.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION;
            JSObject ret = new JSObject();
            ret.put("mac", mac.toString());
            ret.put("secret", secret.toString());
            ret.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
            ret.put("platform", tv ? "androidtv" : "android");
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("identity: " + e.getMessage());
        }
    }

    private static byte[] sha256(String s) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
    }

    /** O aparelho decodifica 4K HEVC 10 bits por hardware? (+ se já falhou num vídeo 4K) */
    @PluginMethod
    public void caps(PluginCall call) {
        boolean supported = false;
        try { supported = supportsUhdHevc10(); } catch (Throwable ignored) { }
        boolean failed = getContext().getSharedPreferences(PlayerActivity.PREFS, Context.MODE_PRIVATE)
            .getBoolean(PlayerActivity.KEY_UHD_FAILED, false);
        JSObject ret = new JSObject();
        ret.put("supported", supported);
        ret.put("failed", failed);
        ret.put("uhd", supported && !failed);
        call.resolve(ret);
    }

    private static boolean supportsUhdHevc10() {
        MediaCodecList list = new MediaCodecList(MediaCodecList.REGULAR_CODECS);
        for (MediaCodecInfo info : list.getCodecInfos()) {
            if (info.isEncoder()) continue;
            boolean hevc = false;
            for (String t : info.getSupportedTypes()) if ("video/hevc".equalsIgnoreCase(t)) hevc = true;
            if (!hevc) continue;
            String name = info.getName().toLowerCase();
            if (name.startsWith("omx.google.") || name.startsWith("c2.android.")) continue; // software: lento demais p/ 4K
            if (Build.VERSION.SDK_INT >= 29 && info.isSoftwareOnly()) continue;
            MediaCodecInfo.CodecCapabilities c = info.getCapabilitiesForType("video/hevc");
            boolean main10 = false;
            for (MediaCodecInfo.CodecProfileLevel pl : c.profileLevels) {
                if (pl.profile == MediaCodecInfo.CodecProfileLevel.HEVCProfileMain10
                    || pl.profile == MediaCodecInfo.CodecProfileLevel.HEVCProfileMain10HDR10
                    || pl.profile == MediaCodecInfo.CodecProfileLevel.HEVCProfileMain10HDR10Plus) main10 = true;
            }
            MediaCodecInfo.VideoCapabilities v = c.getVideoCapabilities();
            if (main10 && v != null && v.isSizeSupported(3840, 2160) && v.areSizeAndRateSupported(3840, 2160, 23.976)) return true;
        }
        return false;
    }

    @ActivityCallback
    private void onPlayerClosed(PluginCall call, ActivityResult result) {
        if (call == null) return;
        int idx = -1;
        long pos = -1, dur = -1;
        if (result.getData() != null) {
            idx = result.getData().getIntExtra("index", -1);
            pos = result.getData().getLongExtra("position", -1L);
            dur = result.getData().getLongExtra("duration", -1L);
        }
        JSObject ret = new JSObject();
        ret.put("index", idx);
        ret.put("position", pos);
        ret.put("duration", dur);
        call.resolve(ret);
    }
}
