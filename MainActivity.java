package com.focuslock.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Bridge between the web UI and the native blocker
        registerPlugin(FocusNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
