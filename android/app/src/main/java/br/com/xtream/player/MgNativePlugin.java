package br.com.xtream.player;

import android.app.UiModeManager;
import android.content.Intent;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.media3.common.MimeTypes;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@CapacitorPlugin(name = "MGNative")
/* loaded from: classes.dex */
public class MgNativePlugin extends Plugin {
    @PluginMethod
    public void load(PluginCall pluginCall) {
        String string = pluginCall.getString("payload");
        if (string == null) {
            pluginCall.reject("payload vazio");
        } else {
            PlayerActivity.pendingPayload = string;
            pluginCall.resolve();
        }
    }

    @PluginMethod
    public void play(PluginCall pluginCall) {
        if (PlayerActivity.pendingPayload == null) {
            pluginCall.reject("lista não carregada");
        } else {
            startActivityForResult(pluginCall, new Intent(getContext(), (Class<?>) PlayerActivity.class), "onPlayerClosed");
        }
    }

    @PluginMethod
    public void identity(PluginCall pluginCall) {
        try {
            String string = Settings.Secure.getString(getContext().getContentResolver(), "android_id");
            if (string == null || string.isEmpty()) {
                string = Build.FINGERPRINT + Build.SERIAL;
            }
            byte[] sha256 = sha256("mgplayer-mac:" + string);
            boolean z = false;
            sha256[0] = (byte) ((sha256[0] & 252) | 2);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                if (i > 0) {
                    sb.append(':');
                }
                sb.append(String.format("%02X", Integer.valueOf(sha256[i] & 255)));
            }
            byte[] sha2562 = sha256("mgplayer-secret:" + string + ":" + getContext().getPackageName());
            StringBuilder sb2 = new StringBuilder();
            for (byte b : sha2562) {
                sb2.append(String.format("%02x", Integer.valueOf(b & 255)));
            }
            UiModeManager uiModeManager = (UiModeManager) getContext().getSystemService("uimode");
            if (uiModeManager != null && uiModeManager.getCurrentModeType() == 4) {
                z = true;
            }
            JSObject jSObject = new JSObject();
            jSObject.put("mac", sb.toString());
            jSObject.put("secret", sb2.toString());
            jSObject.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
            jSObject.put("platform", z ? "androidtv" : "android");
            pluginCall.resolve(jSObject);
        } catch (Exception e) {
            pluginCall.reject("identity: " + e.getMessage());
        }
    }

    private static byte[] sha256(String str) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(str.getBytes(StandardCharsets.UTF_8));
    }

    @PluginMethod
    public void caps(PluginCall pluginCall) {
        boolean z;
        boolean z2 = false;
        try {
            z = supportsUhdHevc10();
        } catch (Throwable unused) {
            z = false;
        }
        boolean z3 = getContext().getSharedPreferences("mgplaytv", 0).getBoolean("uhd_failed", false);
        JSObject jSObject = new JSObject();
        jSObject.put("supported", z);
        jSObject.put("failed", z3);
        if (z && !z3) {
            z2 = true;
        }
        jSObject.put("uhd", z2);
        pluginCall.resolve(jSObject);
    }

    private static boolean supportsUhdHevc10() {
        for (MediaCodecInfo mediaCodecInfo : new MediaCodecList(0).getCodecInfos()) {
            if (!mediaCodecInfo.isEncoder()) {
                boolean z = false;
                for (String str : mediaCodecInfo.getSupportedTypes()) {
                    if (MimeTypes.VIDEO_H265.equalsIgnoreCase(str)) {
                        z = true;
                    }
                }
                if (z) {
                    String lowerCase = mediaCodecInfo.getName().toLowerCase();
                    if (!lowerCase.startsWith("omx.google.") && !lowerCase.startsWith("c2.android.") && (Build.VERSION.SDK_INT < 29 || !mediaCodecInfo.isSoftwareOnly())) {
                        MediaCodecInfo.CodecCapabilities capabilitiesForType = mediaCodecInfo.getCapabilitiesForType(MimeTypes.VIDEO_H265);
                        boolean z2 = false;
                        for (MediaCodecInfo.CodecProfileLevel codecProfileLevel : capabilitiesForType.profileLevels) {
                            if (codecProfileLevel.profile == 2 || codecProfileLevel.profile == 4096 || codecProfileLevel.profile == 8192) {
                                z2 = true;
                            }
                        }
                        MediaCodecInfo.VideoCapabilities videoCapabilities = capabilitiesForType.getVideoCapabilities();
                        if (z2 && videoCapabilities != null && videoCapabilities.isSizeSupported(3840, 2160) && videoCapabilities.areSizeAndRateSupported(3840, 2160, 23.976d)) {
                            return true;
                        }
                    }
                } else {
                    continue;
                }
            }
        }
        return false;
    }

    @ActivityCallback
    private void onPlayerClosed(PluginCall pluginCall, ActivityResult activityResult) {
        long j;
        if (pluginCall == null) {
            return;
        }
        int i = -1;
        long j2 = -1;
        if (activityResult.getData() != null) {
            i = activityResult.getData().getIntExtra("index", -1);
            long longExtra = activityResult.getData().getLongExtra("position", -1L);
            j = activityResult.getData().getLongExtra("duration", -1L);
            j2 = longExtra;
        } else {
            j = -1;
        }
        JSObject jSObject = new JSObject();
        jSObject.put("index", i);
        jSObject.put("position", j2);
        jSObject.put("duration", j);
        pluginCall.resolve(jSObject);
    }
}
