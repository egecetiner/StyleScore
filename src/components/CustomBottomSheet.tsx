import { forwardRef, useCallback } from "react";
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
  BottomSheetBackdrop,
} from "@gorhom/bottom-sheet";
import { useThemeColor } from "@/hooks/useThemeColor";
import { CustomBottomSheetProps } from "@/utils/types";

const CustomBottomSheet = forwardRef<BottomSheetModal, CustomBottomSheetProps>(
  ({ children, onDismiss, scrollable = false, containerStyle }, ref) => {
    const bottomSheetBackground = useThemeColor("bottomSheetBackground");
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
        keyboardBlurBehavior="restore"
        backdropComponent={renderBackdrop}
        ref={ref}
        index={0}
        enableDynamicSizing={true}
        backgroundStyle={{ backgroundColor: bottomSheetBackground }}
        enableContentPanningGesture={false}
        enablePanDownToClose={true}
        onDismiss={onDismiss}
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

export default CustomBottomSheet;
