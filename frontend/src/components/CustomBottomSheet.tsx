import React, { forwardRef, useCallback, useMemo } from "react";
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
  BottomSheetBackdrop,
} from "@gorhom/bottom-sheet";
import { useThemeContext } from "@/context/ThemeContext";
import { CustomBottomSheetProps } from "@/utils/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";

const CustomBottomSheet = forwardRef<BottomSheetModal, CustomBottomSheetProps>(
  ({ children, onDismiss, scrollable = false, containerStyle }, ref) => {
    const { colors } = useThemeContext();
    const bottomSheetBackground = colors.bottomSheetBackground;
    const insets = useSafeAreaInsets();
    
    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior="close"
        />
      ),
      []
    );

    const buttonContainerPadding = useMemo(() => 
      Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom : 0,
      [insets.bottom]
    );

    const backgroundStyle = useMemo(() => 
      ({ backgroundColor: bottomSheetBackground }),
      [bottomSheetBackground]
    );

    const content = useMemo(() => {
      if (scrollable) {
        return (
          <BottomSheetScrollView contentContainerStyle={containerStyle}>
            {children}
          </BottomSheetScrollView>
        );
      }
      return <BottomSheetView style={containerStyle}>{children}</BottomSheetView>;
    }, [scrollable, containerStyle, children]);

    return (
      <BottomSheetModal
        topInset={insets.top}
        bottomInset={buttonContainerPadding}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={renderBackdrop}
        ref={ref}
        index={0}
        enableDynamicSizing={true}
        backgroundStyle={backgroundStyle}
        enableContentPanningGesture={false}
        enablePanDownToClose={true}
        onDismiss={onDismiss}
        enableOverDrag={true}
        stackBehavior="push"
      >
        {content}
      </BottomSheetModal>
    );
  }
);

CustomBottomSheet.displayName = "CustomBottomSheet";

export default React.memo(CustomBottomSheet);
