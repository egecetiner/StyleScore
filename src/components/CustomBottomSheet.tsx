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
    return (
      <BottomSheetModal
        topInset={insets.top}
        keyboardBlurBehavior="restore"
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
