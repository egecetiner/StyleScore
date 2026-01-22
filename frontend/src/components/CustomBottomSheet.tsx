import { forwardRef, useCallback } from "react";
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
  BottomSheetBackdrop,
} from "@gorhom/bottom-sheet";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CustomBottomSheetProps } from "@/utils/types";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";

const CustomBottomSheet = forwardRef<BottomSheetModal, CustomBottomSheetProps>(
  ({ children, onDismiss, scrollable = false, containerStyle }, ref) => {
    const bottomSheetBackground = useThemeColor("bottomSheetBackground");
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

    const buttonContainerPadding = Platform.OS === 'android' && insets.bottom >= 30 ? insets.bottom : 0;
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
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={false}
        enablePanDownToClose={true}
        onDismiss={onDismiss}
        enableOverDrag={true}
        stackBehavior="push"
      >
        {scrollable ? (
          <BottomSheetScrollView contentContainerStyle={containerStyle}>
            {children}
          </BottomSheetScrollView>
        ) : (
          <BottomSheetView style={containerStyle}>{children}</BottomSheetView>
        )}
      </BottomSheetModal>
    );
  }
);

CustomBottomSheet.displayName = "CustomBottomSheet";

export default CustomBottomSheet;
