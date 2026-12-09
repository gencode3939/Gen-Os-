import QtQuick 2.0
import Calamares.Slideshow 1.0

Presentation {
    id: presentation

    Timer {
        interval: 6000
        running: true
        repeat: true
        onTriggered: presentation.goToNextSlide()
    }

    Slide {
        Rectangle {
            width: 800; height: 450; radius: 18
            gradient: Gradient {
                GradientStop { position: 0.0; color: "#3DDC97" }
                GradientStop { position: 0.5; color: "#22C3E6" }
                GradientStop { position: 1.0; color: "#7C5CFF" }
            }
            Text {
                anchors.centerIn: parent
                text: "Gen OS kuruluyor…"
                color: "#04121A"
                font.pixelSize: 34
                font.bold: true
            }
        }
    }

    Slide {
        Rectangle {
            width: 800; height: 450; radius: 18; color: "#0A1122"
            Column {
                anchors.centerIn: parent; spacing: 16
                Text { text: "Windows uygulamaların hazır"; color: "#F2F6FC"; font.pixelSize: 30; font.bold: true }
                Text { text: ".exe dosyalarını çift tıkla, çalışsın."; color: "#A9B7CC"; font.pixelSize: 17 }
            }
        }
    }

    Slide {
        Rectangle {
            width: 800; height: 450; radius: 18; color: "#0A1122"
            Column {
                anchors.centerIn: parent; spacing: 16
                Text { text: "2 GB RAM yeter"; color: "#3DDC97"; font.pixelSize: 30; font.bold: true }
                Text { text: "zRAM + hafif kabuk = patates PC'de akıcı."; color: "#A9B7CC"; font.pixelSize: 17 }
            }
        }
    }
}
