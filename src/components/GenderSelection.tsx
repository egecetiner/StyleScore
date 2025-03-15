import { Genders, GenderSelectionProps } from '@/utils/types';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { useMemo, useCallback } from 'react';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useTranslation } from 'react-i18next';

//bu component öldü gibi ama lazım olur belki diye saklayacağım.
const GenderSelection = ({ selectedGender, setSelectedGender, isVoted, containerStyle }: GenderSelectionProps) => {
    const text = useThemeColor('text');
    const background = useThemeColor('background');
    const genderBorder = useThemeColor('genderBorder');
    const { t } = useTranslation();
    
    const getButtonStyle = useCallback(
        (gender: string) => {
            const isSelected = selectedGender[0] === gender && selectedGender.length === 1;
            return {
                containerStyle: {
                    backgroundColor: isSelected ? text : background,
                },
                textStyle: {
                    color: isSelected ? background : text,
                },
            };
        },
        [selectedGender]
    );

    const buttonStyles = useMemo(
        () => ({
            all: getButtonStyle(Genders.All),
            men: getButtonStyle(Genders.Men),
            women: getButtonStyle(Genders.Women)
        }),
        [selectedGender, getButtonStyle]
    );

    const createButton = useCallback(
        (gender: string, label: string, styleKey: keyof typeof buttonStyles, disabledCondition: boolean) => (
            <TouchableOpacity
                key={gender}
                disabled={disabledCondition || !isVoted}
                onPress={() => setSelectedGender([gender])}
                style={[styles.genderContainer, buttonStyles[styleKey].containerStyle, { borderColor: genderBorder }]}
            >
                <Text style={[styles.genderText, buttonStyles[styleKey].textStyle]}>{label}</Text>
            </TouchableOpacity>
        ),
        [buttonStyles, setSelectedGender]
    );

    return (
        <View style={[styles.container, containerStyle]}>
            {createButton(Genders.All, t("all"), 'all', selectedGender[0] === Genders.All)}
            {createButton(Genders.Men, t("men"), 'men', selectedGender[0] === Genders.Men && selectedGender.length == 1)}
            {createButton(Genders.Women, t("women"), 'women', selectedGender[0] === Genders.Women && selectedGender.length == 1)}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginLeft: 16,
        flexDirection: 'row',
        width: 220,
    },
    genderContainer: {
        height: 30,
        borderWidth: 1,
        borderRadius: 8,
        paddingVertical: 6,
        paddingHorizontal: 10,
        marginRight: 8,
        display: 'flex',
        justifyContent: 'center',
    },
    genderText: {
        fontFamily: "IBMPlexSansRegular",
        fontSize: 14,
        fontWeight: '500',
    },
});

export default GenderSelection;
